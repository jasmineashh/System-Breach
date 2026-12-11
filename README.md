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

## Planned Features

- Private multiplayer rooms for 4–8 players
- Real-time 2D character movement
- Eight rooms and a central Meeting Hub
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
- Cloud monitoring dashboard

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

Development baseline completed.

Verified:
- Frontend and backend communication
- Socket.IO connectivity
- Multiple simultaneous clients
- Client disconnection
- Frontend production build
- Dependency security audits

Gameplay, database integration and AWS deployment
are currently under development.

## Security

Never commit passwords, access tokens, AWS keys,
database credentials or private environment files.

All cloud-themed missions are simulations and
never modify actual cloud infrastructure.
