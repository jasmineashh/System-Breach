# SYSTEM BREACH — Development Contract

## 1. Project

- Version: 2
- Name: System Breach — Cloud Station 01
- Platform: Browser-based 2D multiplayer game
- Players: 4–8 per private room
- Repository: jasmineashh/System-Breach

## 2. Team

- Jasmine
- Yara
- Nour

Primary responsibilities:

- Jasmine: Cloud and Backend
- Yara: Game and Multiplayer
- Nour: Frontend and UI/UX

Responsibilities are flexible.
Everyone can contribute to every component.

## 3. GitHub Workflow

Existing branches:

- main
- feature/cloud-backend
- feature/game-multiplayer
- feature/frontend-ui

Rules:

1. Keep main stable.
2. Synchronize before starting a new task.
3. Coordinate before editing shared files.
4. Use feature branches for development.
5. Test before committing.
6. Use pull requests for integration.
7. Never force-push shared branches.
8. Never commit credentials or secrets.
9. Do not overwrite teammate contributions.
10. Record completed work in PROGRESS.md.

## 4. Approved Visual Identity

- Bright and colorful space station.
- Smooth 2D cartoon graphics.
- Cute rounded astronaut characters.
- Glossy blue visors.
- Bold rounded outlines.
- Eight selectable suit colors.
- Simple reusable walking animations.
- Customizable hats and accessories.
- Original System Breach artwork.
- No copied Among Us game assets.
- Normal lighting is bright.
- Sabotage introduces emergency lighting.

All new visual designs require team discussion
and approval before implementation.

## 5. Technology Stack

Frontend:
- HTML, CSS, JavaScript
- Vite
- Phaser
- Socket.IO Client

Backend:
- Node.js
- Express
- Socket.IO
- PostgreSQL

Cloud:
- Amazon EC2
- Amazon RDS
- Amazon S3
- AWS Lambda
- Amazon CloudWatch

AWS Region: us-east-1

## 6. Project Structure

client/   — Game and frontend
server/   — Backend and multiplayer server
shared/   — Shared constants and contracts
aws/      — Cloud infrastructure
docs/     — Project documentation

## 7. Socket.IO Event Names

Client to server:

- createRoom
- joinRoom
- playerReady
- startGame
- playerInput
- openTask
- completeTask
- eliminatePlayer
- reportPlayer
- callMeeting
- chatMessage
- submitVote
- triggerSabotage
- repairSabotage

Server to client:

- lobbyState
- assignRole
- gameState
- gameOver

Detailed payload schemas and acknowledgments
must be agreed before implementing each feature.

## 8. Game Security

The server is authoritative.

The server controls:

- Player positions and movement validation
- Secret roles
- Task completion
- Eliminations
- Sabotage
- Voting
- Match timers
- Winning conditions

Clients must not decide game outcomes.

Secret roles must never appear in public
game state messages.

Validate all player actions on the server.

## 9. Local Development

Frontend: http://localhost:5173
Backend: http://localhost:3000

Install dependencies using the committed
package-lock.json files and npm ci.

Frontend startup:

npm run dev -- --port 5173 --strictPort

Backend startup:

npm run dev

On Windows PowerShell, npm.cmd may be used
instead of npm.

## 10. Current Verified Baseline

Commit: 30d31d1

- Frontend operational.
- Backend operational.
- Health endpoint operational.
- Socket.IO operational.
- Three simultaneous connections tested.
- Client disconnection tested.
- Zero reported npm audit vulnerabilities.
- Team development branches created.

## 11. Pending Work

- Teammate environment and access verification
- Shared README
- Map design approval
- Figma design system
- Original character sprites
- Phaser gameplay
- Multiplayer rooms
- Secret roles
- Five interactive mini-games
- Sabotage
- Emergency meetings
- Voting and chat
- Authentication
- Database integration
- Leaderboard
- Match history
- AWS deployment
- Monitoring dashboard
- Performance and security testing
- Final presentation and demonstration

## 12. Development Principles

Functionality before excessive polishing.

Security throughout development.

No major architecture or scope changes
without team discussion.

No visual implementation before approval.

No invented test results.

All cloud-themed missions simulate cloud
operations and never sabotage real resources.
