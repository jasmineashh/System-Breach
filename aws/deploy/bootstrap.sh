#!/usr/bin/env bash
set -euo pipefail
# Run on a fresh Ubuntu 24.04 x86_64 EC2 instance, as root.
[[ $EUID -eq 0 ]] || { echo 'Run with sudo.' >&2; exit 1; }
source /etc/os-release
[[ $ID == ubuntu && $VERSION_ID == 24.04 && $(uname -m) == x86_64 ]] || {
  echo 'Expected Ubuntu 24.04 x86_64; stop and inspect AMI.' >&2; exit 1;
}
[[ $# -eq 1 ]] || { echo 'Usage: sudo bash bootstrap.sh /absolute/path/to/extracted-release' >&2; exit 1; }
release=$(realpath "$1")
for f in server/index.js server/production.js server/package-lock.json client/package-lock.json; do
  [[ -f "$release/$f" ]] || { echo "Release is missing $f" >&2; exit 1; }
done
[[ ! -e "$release/server/.env" && ! -e "$release/client/.env" && ! -d "$release/server/node_modules" && ! -d "$release/client/node_modules" ]] || {
  echo 'Release must contain source and lockfiles, not secrets or local dependencies.' >&2; exit 1;
}
[[ ! -e /opt/system-breach/app ]] || { echo 'Existing install detected; do not overwrite it.' >&2; exit 1; }
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y nginx curl ca-certificates xz-utils postgresql-client snapd
systemctl enable --now snapd.socket
if ! snap list certbot >/dev/null 2>&1; then snap install --classic certbot; fi
cert_version=$(/snap/bin/certbot --version | awk '{print $NF}')
dpkg --compare-versions "$cert_version" ge 5.4 || { echo 'Certbot 5.4+ required for IP certificates.' >&2; exit 1; }

NODE_VERSION=24.24.0
node_tar="node-v${NODE_VERSION}-linux-x64.tar.xz"
download=$(mktemp -d)
trap 'rm -rf "$download"' EXIT
(
  cd "$download"
  curl --fail --show-error --silent --location --retry 3 "https://nodejs.org/dist/v${NODE_VERSION}/$node_tar" -o "$node_tar"
  curl --fail --show-error --silent --location --retry 3 "https://nodejs.org/dist/v${NODE_VERSION}/SHASUMS256.txt" -o SHASUMS256.txt
  grep -E "^[a-f0-9]{64}  $node_tar$" SHASUMS256.txt | sha256sum --check -
  install -d /opt/system-breach/node
  tar -xJf "$node_tar" --strip-components=1 -C /opt/system-breach/node
)
export PATH="/opt/system-breach/node/bin:/usr/bin:/bin"
[[ $(node -v) == "v$NODE_VERSION" ]] || exit 1
if ! id system-breach >/dev/null 2>&1; then
  useradd --system --create-home --home-dir /var/lib/system-breach --shell /usr/sbin/nologin system-breach
fi
install -d -m 0755 /opt/system-breach/app
cp -a "$release/server" "$release/client" /opt/system-breach/app/
chown -R system-breach:system-breach /opt/system-breach/app
run_as_app() { runuser -u system-breach -- env "PATH=$PATH" HOME=/var/lib/system-breach "$@"; }
(
  cd /opt/system-breach/app/server
  run_as_app npm ci --omit=dev --no-audit --no-fund
  run_as_app node --check index.js
)
(
  cd /opt/system-breach/app/client
  run_as_app npm ci --include=dev --no-audit --no-fund
  run_as_app npm run build
)
[[ -s /opt/system-breach/app/client/dist/index.html ]]
# Code is immutable to the running service; only the build user needed write access.
chown -R root:root /opt/system-breach/app
chmod -R go-w /opt/system-breach/app
install -d -m 0755 /etc/system-breach /var/www/sb-acme
curl --fail --silent --show-error --location --retry 3 \
  https://truststore.pki.rds.amazonaws.com/us-east-1/us-east-1-bundle.pem \
  -o /etc/system-breach/rds-ca.pem
chmod 0644 /etc/system-breach/rds-ca.pem
openssl x509 -in /etc/system-breach/rds-ca.pem -noout >/dev/null
install -m 0644 "$release/aws/deploy/system-breach.service" /etc/systemd/system/system-breach.service
systemctl daemon-reload
# Dedicated EC2 instance only; remove Ubuntu's default welcome page.
rm -f /etc/nginx/sites-enabled/default
install -m 0644 "$release/aws/deploy/nginx-challenge.conf" /etc/nginx/sites-available/system-breach
ln -sfn /etc/nginx/sites-available/system-breach /etc/nginx/sites-enabled/system-breach
nginx -t
systemctl enable --now nginx
systemctl reload nginx
echo 'EC2 BOOTSTRAP: READY — HTTPS and RDS configuration not yet activated'
node -v
/snap/bin/certbot --version
