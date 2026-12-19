# Local completion checkpoint — 20 December 2026

Base commit: d9ba70f. No AWS resources were created, no deployment or public
production configuration was attempted. Step 4.3/4.4 remain intentionally deferred.

## What changed
- A shared hashed-cookie session lookup is used by HTTP and Socket.IO.
  Exact localhost frontend origin is enforced at Engine.IO and the handshake.
  Each admitted gameplay packet revalidates the session. Idle connections are
  periodically checked, and HTTP logout/reissue disconnects the old session.
  One account cannot occupy multiple room slots. Socket client identity is
  ignored for joining; server profile supplies the name, color and hat.
- Finished matches receive a UUID. Winner capture occurs at authoritative
  transitions before room members are removed. PostgreSQL stores the match,
  participant outcomes and archive outbox in one transaction. Duplicate
  outcomes do not count twice. Abandoned matches are not written as wins.
  Records, history and statistics endpoints require sign-in. The leaderboard
  exposes usernames and aggregate statistics only.
- A background outbox worker is disabled unless SB_ARCHIVE_BUCKET is set.
  It uses the SDK default credential provider chain, region us-east-1,
  private S3 keys and conditional writes. Failures retry with backoff.
  A separate Lambda handler consumes ObjectCreated events for the matches/
  prefix and writes one immutable analytics contribution per match with a
  conditional write; summing the analytics/matches/ prefix gives totals
  without double-counting. CloudWatch-compatible EMF output is emitted on
  new contributions, along with sanitized structured application logs.
  CloudWatch collection and the S3 trigger are NOT configured/deployed.
- Victory return explicitly destroys online overlays and listeners before
  Phaser shutdown, then returns to the existing signed-in home menu.
- Original map, assets, game rules, core missions and local PostgreSQL auth
  credentials are unaffected.

## Verification
Server: 43 tests passed. Client: 68 tests passed. Total: 111 tests passed.
The four-real-socket test exercises actual Socket.IO with isolated accounts and
the real SQL schema in a disposable PGlite (PostgreSQL WASM) database.
It covers origin rejection, missing/expired/revoked sessions, spoof prevention,
same-account slot rejection, movement/correction, a real network mission RPC,
voting, winner persistence, records, a fresh room and abandonment handling.
A separate test reopens an on-disk PGlite database and checks transactional
rollback and idempotency. The S3/Lambda tests use injected mocks, not live AWS.
Vite production build passes with the existing bundle-size warning.
Chromium browser verification passed for registration, records, leaderboard,
and return to the menu after Engineer and Rogue outcomes, using three other
authenticated Socket.IO clients. The full standalone PostgreSQL server smoke
test and actual AWS evidence remain for the team.

## Local access
Keep SB_ARCHIVE_BUCKET unset in local .env. Start the existing PostgreSQL
service. Use Node 24.7+, npm ci in both server and client; launch their existing
dev scripts. Use http://localhost:5173 and separate browser profiles for
four different accounts. The database migrations run automatically at startup.
Never include server/.env or credentials in Git or screenshots.

## Remaining limitations
- One-process live room state; disconnect abandons an active match.
- Match save failures retry in memory until PostgreSQL is available. If the
  process crashes before the transaction commits, that match can be lost.
  After commit, archive jobs are durable and retryable.
- S3 outbox worker is single-process. Concurrent future workers would require
  a lease/claim strategy. Immutable analytics records are the source of truth;
  metric delivery is best effort, not a transactional count.
- No load testing, production TLS, AWS IAM/networking, live AWS validation or
  final hosted video. Production/non-loopback guard stays enabled.
- Future scaling: shared authoritative room state, Socket.IO adapter,
  load balancer/sticky sessions as needed, database pooling and asynchronous
  archive processing. Do not claim horizontal game scaling now.
