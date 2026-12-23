#!/usr/bin/env bash
set -euo pipefail
umask 077
[[ $EUID -eq 0 ]] || { echo 'Run with sudo.' >&2; exit 1; }
script_dir=$(cd "$(dirname "$0")" && pwd)
node=/opt/system-breach/node/bin/node
[[ -x "$node" && -r /etc/system-breach/rds-ca.pem && -s /opt/system-breach/app/client/dist/index.html ]] || {
  echo 'Run bootstrap first.' >&2; exit 1;
}
[[ ! -e /etc/system-breach/app.env ]] || { echo 'Configuration already exists. Stop and inspect; not overwriting credentials.' >&2; exit 1; }
# Verify region and assigned public IPv4 with EC2 IMDSv2. Never display token.
token=$(curl -fsS --connect-timeout 3 --max-time 5 -X PUT -H 'X-aws-ec2-metadata-token-ttl-seconds: 60' http://169.254.169.254/latest/api/token)
metadata() { curl -fsS --connect-timeout 3 --max-time 5 -H "X-aws-ec2-metadata-token: $token" "http://169.254.169.254/latest/meta-data/$1"; }
region=$(metadata placement/region)
ip=$(metadata public-ipv4)
unset token
[[ $region == us-east-1 ]] || { echo 'Wrong AWS region.' >&2; exit 1; }
"$node" --input-type=module -e 'import {isIP} from "node:net"; if(isIP(process.argv[1])!==4) process.exit(1)' "$ip"
printf 'Public HTTPS origin: https://%s\n' "$ip"
read -r -p 'RDS endpoint (hostname only): ' endpoint
[[ "$endpoint" =~ ^[a-z0-9][a-z0-9.-]*\.us-east-1\.rds\.amazonaws\.com$ ]] || { echo 'Invalid or non-us-east-1 RDS endpoint.' >&2; exit 1; }
read -r -p 'Private S3 archive bucket: ' bucket
[[ "$bucket" =~ ^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$ ]] || { echo 'Invalid S3 bucket name.' >&2; exit 1; }
read -r -p 'Email for Let’s Encrypt account notices: ' email
[[ "$email" == *@*.* ]] || { echo 'Email required.' >&2; exit 1; }
read -r -s -p 'RDS system_breach_app password (not master password): ' password
echo
[[ -n "$password" ]] || { echo 'Password required.' >&2; exit 1; }
# Check app login without exposing the password in a command argument.
PGPASSWORD="$password" PGSSLMODE=verify-full PGSSLROOTCERT=/etc/system-breach/rds-ca.pem \
  psql -w -h "$endpoint" -U system_breach_app -d system_breach -v ON_ERROR_STOP=1 -Atc 'SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()' | grep -qx t
echo 'RDS: verified TLS and application database login'
echo 'Requesting trusted public IPv4 certificate (HTTP port 80 must be reachable) ...'
/snap/bin/certbot certonly --non-interactive --agree-tos --email "$email" \
  --preferred-profile shortlived --webroot --webroot-path /var/www/sb-acme \
  --ip-address "$ip" --cert-name "$ip" --deploy-hook 'systemctl reload nginx'
[[ -s "/etc/letsencrypt/live/$ip/fullchain.pem" && -s "/etc/letsencrypt/live/$ip/privkey.pem" ]]
# Use a fixed exact Host and overwrite forwarding headers; do not trust client-supplied values.
sed "s/__PUBLIC_IP__/$ip/g" "$script_dir/nginx-https.conf.template" > /etc/nginx/sites-available/system-breach
chmod 0644 /etc/nginx/sites-available/system-breach
nginx -t
systemctl reload nginx
envtmp=$(mktemp /etc/system-breach/app.env.XXXXXX)
trap 'rm -f "$envtmp"; unset password' EXIT
printf '%s' "$password" | "$node" --input-type=module -e '
  import {readFileSync} from "node:fs";
  const [ip,endpoint,bucket]=process.argv.slice(1);
  const password=encodeURIComponent(readFileSync(0,"utf8"));
  const lines=[
    "NODE_ENV=production","HOST=127.0.0.1","PORT=3000",
    "CLIENT_ORIGIN=https://"+ip,
    "DATABASE_URL=postgresql://system_breach_app:"+password+"@"+endpoint+":5432/system_breach",
    "RDS_CA_FILE=/etc/system-breach/rds-ca.pem",
    "SB_ARCHIVE_BUCKET="+bucket,"AWS_REGION=us-east-1","AWS_DEFAULT_REGION=us-east-1",
  ];
  process.stdout.write(lines.join("\n")+"\n");
' "$ip" "$endpoint" "$bucket" > "$envtmp"
unset password
chmod 0600 "$envtmp"
chown root:root "$envtmp"
mv "$envtmp" /etc/system-breach/app.env
systemctl enable --now system-breach
# Validate TLS certificate without bypassing trust, even if the public IP doesn't hairpin.
for attempt in $(seq 1 30); do
  if curl --noproxy '*' --connect-to "$ip:443:127.0.0.1:443" --fail --silent --show-error "https://$ip/api/db/health"; then
    printf '\nEC2 PRODUCTION HTTPS: READY — https://%s\n' "$ip"
    exit 0
  fi
  sleep 2
done
echo 'Production health check failed; inspect sanitized systemd logs. Do not expose port 3000.' >&2
exit 1
