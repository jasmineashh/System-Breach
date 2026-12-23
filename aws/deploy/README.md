# System Breach — EC2 deployment preparation
Target: fresh Ubuntu 24.04 LTS x86_64 EC2 (t3 burstable if allowed), us-east-1.
Node 24.24.0 pinned, SHA-256 checked against the official HTTPS release manifest.
Do not run these scripts until the AWS Academy lab is active and approved.

## Before activation
- Review sandbox restrictions. EC2 security group allows 80/443 (public certificate
  validation and HTTPS), SSH only from the authorized source, never 3000 or 5432.
  Use existing LabInstanceProfile. RDS SG permits 5432 from EC2 SG only; non-public.
- Create RDS PostgreSQL (master for administration only, storage <=100 GB gp2,
  allowed burstable instance), a private encrypted S3 archive bucket, and Lambda
  with LabRole. No IAM role/policy creation. Confirm current lab permissions.
- From EC2 via psql with PGSSLMODE=verify-full and the downloaded AWS CA,
  connect using the RDS admin account, create role system_breach_app LOGIN,
  use psql's interactive \password command, and create database system_breach
  owned by system_breach_app. No credentials in commands or screenshots.
- Configure Lambda handler index.handler, ARCHIVE_BUCKET, S3 notification for
  matches/ + .json only, standard CloudWatch logs and EMF metrics.
- Use a clean git archive of the verified commit (no .env, node_modules, keys),
  extract on EC2 as a normal SSH user, then execute:
    sudo bash ~/sb-release/aws/deploy/bootstrap.sh ~/sb-release
    sudo bash ~/sb-release/aws/deploy/configure.sh
  The second script prompts for actual RDS endpoint, private bucket, certificate
  email and the separate app role password. It obtains the EC2 IP/region through
  IMDSv2. It cannot guarantee lab access or certificate issuance until tested.
- If any setup fails, stop and inspect; do not rerun bootstrap over an existing
  installation or weaken TLS. Public IP certificates last about six days and
  stop/start may change EC2 public IP. The sandbox deletes resources on expiry.
- Actual hosted test: /api/health and /api/db/health, register/login,
  four distinct browser profiles, match outcome, return to menu, history,
  S3 match archive, Lambda analytics object, CloudWatch logs/metric.
