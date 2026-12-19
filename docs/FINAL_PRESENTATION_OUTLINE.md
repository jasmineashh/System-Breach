# System Breach — final presentation working outline (not submission-ready)
## 1. Title
System Breach — Cloud Station 01 | Version 2, AAST Cloud Computing.
Team: Jasmine, Yara, Nour.
## 2. Goal
A multiplayer educational social deduction game where Engineers maintain a
cloud station and a hidden Rogue sabotages simulated services.
## 3. Player flow
Register/login → customize astronaut → join private 4–8 player room →
missions and sabotage → meetings/voting → match result → records.
## 4. Architecture
Use architecture.svg. Label EC2/RDS/S3/Lambda/CloudWatch as planned, not
deployed. Explain that simulated missions do not access live AWS.
## 5. Security
Argon2id hashes, HttpOnly sessions, origin and socket validation, canonical
account identity, role privacy, server-controlled outcomes and private archive.
## 6. Data and analytics
Match UUID, transactional results and outbox, sanitized S3 JSON, idempotent
Lambda analytics records and CloudWatch-compatible logs.
## 7. Testing and results
43 server + 68 client tests, Vite production build. Four real socket clients
with local PostgreSQL-compatible PGlite test DB. Actual RDS validation pending.
## 8. Hardest engineering problem
Authoritative shared live state and duplicate/revoked input; enforce identity
and game rules on server, use idempotent writes for outcomes.
## 9. Scalability and limitations
Current one-node rooms and database pool. Future shared room state and
Socket.IO adapter; no claimed load tests. Sandbox expiry and TLS not yet tested.
## 10. Live demonstration / conclusion
Replace this section with genuine hosted app screenshots, real AWS console
evidence, and demo recording after deployment. Never show secrets.
No deployment proof or video is included in the local update.
