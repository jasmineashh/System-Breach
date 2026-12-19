# SYSTEM BREACH

### Cloud Station 01 — Version 2

A real-time multiplayer social deduction game
set inside a colorful futuristic cloud space station.

Developed as part of the AAST Cloud Computing
course, Fall 2026–2027.

## Team

| Member | Primary Responsibility |
|---|---|
| Jasmine | Cloud & Backend |
| Yara | Game & Multiplayer |
| Nour | Frontend & UI/UX |

All members collaborate across the entire project.

## Game Concept

Players are cloud engineers responsible for
maintaining a futuristic space station.

One hidden Rogue Agent attempts to sabotage
the station while the engineers complete tasks
and identify the rogue.

## Implemented gameplay and planned cloud features

- Private multiplayer rooms for 4–8 players
- Real-time 2D character movement
- Seven-room station including Meeting Hub
- Customizable cartoon astronaut characters
- Five cloud-themed interactive mini-games
- Secret role assignment
- Eliminations and reporting
- Emergency meetings
- Chat and voting
- Sabotage and repair
- Spectator mode
- Authentication
- Match history
- Global leaderboard
- Cloud monitoring dashboard (planned; live AWS evidence pending)

## Technology Stack

Frontend:
- HTML, CSS and JavaScript
- Vite
- Phaser
- Socket.IO Client

Backend:
- Node.js
- Express
- Socket.IO
- PostgreSQL

AWS:
- Amazon EC2
- Amazon RDS
- Amazon S3
- AWS Lambda
- Amazon CloudWatch

AWS region: us-east-1

## Project Structure

    System-Breach/
    ├── client/
    ├── server/
    ├── shared/
    ├── aws/
    ├── docs/
    ├── .gitignore
    └── README.md

## Local Installation

Requirements:
- Node.js 24
- npm
- Git
- VS Code (recommended)

Clone the repository:

    git clone https://github.com/jasmineashh/System-Breach.git
    cd System-Breach

Install frontend dependencies:

    cd client
    npm ci

Install backend dependencies:

    cd ../server
    npm ci

## Run Locally

Terminal 1 — Backend:

    cd server
    npm run dev

Terminal 2 — Frontend:

    cd client
    npm run dev -- --port 5173 --strictPort

Frontend: http://localhost:5173

Backend: http://localhost:3000

Health API: http://localhost:3000/api/health

Windows PowerShell users may replace npm with
npm.cmd if script execution is restricted.

## Development Branches

- main
- feature/cloud-backend
- feature/game-multiplayer
- feature/frontend-ui

Use feature branches and pull requests.
Keep main stable and coordinate shared changes.

## Documentation

- [Development Progress](docs/PROGRESS.md)
- [Development Contract](docs/DEVELOPMENT_CONTRACT.md)

## Visual Identity

- Bright and colorful space station
- Cute rounded astronaut characters
- Glossy blue visors
- Smooth 2D cartoon graphics
- Customizable colors and accessories
- Original cloud-themed artwork

All visual designs require team approval
before implementation.

## Current Status

Local integration checkpoint based on d9ba70f: authenticated multiplayer, profile
persistence, five crew missions, server-authoritative game rules, match history,
statistics, leaderboard and locally tested archive/analytics code.

Use a local PostgreSQL database owned by a non-superuser application role.
Create an ignored server/.env with DATABASE_URL, HOST=127.0.0.1 and
CLIENT_ORIGIN=http://localhost:5173. Do not share actual credentials.
Visit http://localhost:3000/api/db/health to verify connectivity.
Node 24.7+ is required for the password hashing API.

From the repository root, run:

    cd server
    npm ci
    npm test
    cd ../client
    npm ci
    node --test
    npm run build

The browser must use localhost consistently. Online rooms require a valid
account session; use separate browser profiles for four distinct players.
The main menu's Records button shows personal stats, completed matches
and the leaderboard.

The AWS service integration is prepared locally, not deployed. The server
still refuses production or non-loopback startup. Do not remove that guard
without approved TLS and deployment preparation. No AWS resources were created.

See [local implementation notes](docs/LOCAL_COMPLETION.md) and
[planned AWS architecture](docs/architecture.svg).

## Security

Never commit passwords, access tokens, AWS keys,
database credentials or private environment files.

All cloud-themed missions are simulations and
never modify actual cloud infrastructure.
