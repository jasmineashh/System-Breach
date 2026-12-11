
00: Connected players 4
05: Connected players 8
10: Connected players 7
15: Connected players 12
20: Connected players 9
25: Connected players 16
30: Connected players 18
35: Connected players 15
40: Connected players 22
45: Connected players 19
50: Connected players 27
55: Connected players 24







Engineer victories
Rogue victories
Engineer victories: 112
Rogue victories: 74














































































System Breach — Cloud Station 01 | Version 2
Approved design baseline — Phase 2
This document consolidates the approved design discussions. It supplements the master project handover and university assignment; it does not replace them. Design approval is not implementation or test completion. Changes to scope or major architecture require discussion. All gameplay cloud actions are fictional simulations.

1. Art direction and assets
Bright, polished 2D cartoon sci-fi, slightly angled top-down gameplay. Use original rounded astronaut characters with glossy blue visors, short legs, cloud badges and dark outlines; no copied commercial game assets. Reuse a base sprite with eight suit colors, separate accessories, simple walk frames and mirrored side views where suitable. Keep characters more saturated than scenery. No excessive neon, washed-out pastel backgrounds, or clutter. White/light grey metal, rounded doors, large space windows, plants, coherent lighting and floor textures. Stronger red/orange alarm lighting only during emergencies. Use readable playful typography, rounded controls, subtle shadows and clear state indicators beyond color alone.

Palette reference
Token	Hex
Wall	#F4F7FB
Metal	#CBD5E1
Outline	#34465E
Space window	#344F79
Blue	#4285D4
Green	#39B981
Yellow	#F2BB40
Purple	#9270D4
Pink	#DF72A5
Red	#DB6267
Cyan	#35BBD4
Orange	#F39A50
These are reference colors, not mandatory foreground/background pairings. Check contrast in implementation. Use moderate saturation for room floors and stronger accents for interactive elements.

2. Map and movement
Orbital ring with continuous outer corridor and four cardinal connections to central Meeting Hub. Avoid main-route dead ends. Provisional world 2400 × 2400 px, 32 px tiles, 48 × 64 px characters, 128–192 px corridors; tune through collision and travel-time tests. Spawn at hub. Tiled is optional. Solid walls and equipment have collision. Optional rogue-only maintenance ducts (Security, Network, Storage, Power) only after core gameplay works.

Location	Position	Accent	Function
EC2 Server Room	N	Blue	Server recovery
Network Center	NE	Lavender	Cable repair
Control Room	E	Periwinkle	Navigation/decor
Monitoring Room	SE	Aqua	Monitoring decor
Power Station	S	Orange	Emergency repair
Storage Room	SW	Yellow	File sorting
Database Room	W	Mint	Sequence recovery
Security Room	NW	Pink	Access code
Meeting Hub	Center	White/cyan	Emergency button, hologram, seats
Camera follows local player, not whole station. Walls block line of sight. Provisional vision radius multipliers: engineer normal 100%, rogue 135%, engineer during sabotage 48%. Server filters individual snapshots so unseen positions/actions and hidden roles are not leaked. Minimap shows room names, own location and assigned tasks, not other player positions. Spectators may have expanded vision but cannot communicate with living players. Validate movement, collision and interactions server-side.

3. Home, lobby and wardrobe
Home: animated space scenery plus customized astronaut showcase; Play, Customize, Leaderboard, How to Play, Settings, account access. Subtle animation; music only if suitable licensed/original assets and time permit.

Private lobby: six-character room code, 4–8 authenticated players, physical Crew Preparation Room with movement, player count, readiness, host start, copy code, leave, wardrobe station. Start requires sufficient players and readiness. Lobby chat optional. Server controls roster and start eligibility.

Wardrobe: wider room view, smaller character preview, same station architecture and balanced colors. Eight suit colors (red, blue, green, yellow, pink, purple, orange, cyan); unique suit colors per room. Free cosmetics; no shop or currency. Color first, then hats, headgear, backpacks and extras. Save appearance to profile; reset appearance allowed.

4. HUD and controls
Top left crew progress, collapsible personal task list on left, map/settings top right, room label bottom left, contextual actions bottom right, names above visible players. WASD/arrows move; E interact; R report; Q eliminate (rogue); F sabotage (rogue); M map; Esc settings. Clickable equivalents. Grey out unavailable actions. Rogue-only controls private, fake task list. Spectator map and spectate controls. Duct control only if optional ducts implemented.

5. Five task mini-games
Task	Mechanic	Target duration (estimate)
EC2 Server Recovery	Activate six offline simulated servers	5–10 s
Network Repair	Match four colored/numbered cables to ports	10–15 s
Database Recovery	Memorize randomized flashing sequence and reproduce	10–20 s
Identity Verification	Memorize temporary four-digit fictional code and enter	5–10 s
Cloud Storage	Sort six files into Images, Documents, Videos	10–15 s
Server generates and validates challenge state; proximity and assignment required. Closing unfinished task permits returning later. Successful completion updates progress once, shows short success feedback and closes automatically after about one second. NO Play Again button for completed missions. Failed attempts may retry. Drag-and-drop optional where click interactions already work. Fake rogue tasks do not contribute to real task progress. These are educational metaphors, not actual infrastructure operations or real authentication.

6. Match rules, meetings and sabotage
One hidden Rogue Agent, other players Cloud Engineers. Server authoritative roles, timers, eliminations, votes and outcomes. Provisional elimination cooldown 20 seconds. Engineer win when required tasks complete or rogue ejected; rogue wins at parity or unrepaired sabotage expiry. Remove incomplete tasks of eliminated/disconnected engineers with guard against accidental task wins; check parity first. Test edge cases and reconnect policy before finalizing.

Emergency meetings: freeze gameplay, approximately two-second announcement and alarm, 30 seconds discussion, 20 seconds voting; one vote per living player, skip allowed, votes hidden until voting closes. Ties/skip winning: no ejection. One emergency button call per living player. Eliminated players cannot vote or chat with living players. Ejection animation reveals role and transitions ejected player to spectator. Body reports require valid proximity. Server enforces phases and timers.

Critical power failure: rogue-only sabotage panel with static station diagram; 30-second shared countdown, reduced engineer vision, red emergency lighting, alarm; rogue retains enhanced vision. At least one engineer must reach Power Station and activate four switches in server-generated order. Incorrect order resets attempt. Successful repair restores lighting and vision, closes challenge automatically, and starts 45-second cooldown. No Play Again; new sabotage permits new repair. Emergency button disabled during sabotage; valid body report allowed and meeting pauses countdown, resumes afterward if match continues. Server decides deadline and outcome. Validate map travel times against the countdown and balance before release.

7. Authentication
Crew Access Terminal: sign in, create account, logout. Unique username 3–20 characters; valid unique email; minimum 12-character password; confirmation matches. Default appearance initially. Persistent profile and statistics stored in RDS PostgreSQL. Argon2id password hashing, backend validation, secure sessions, HTTPS, login rate limiting, no secrets exposed to client. Password reset optional; no guest accounts, Google sign-in or MFA in planned scope. Authentication implementation must enforce socket access too.

8. Results and leaderboard
Personal victory/defeat, winning team, rogue reveal, match duration, role, missions, return to lobby or main menu. Profile shows character, rank, matches, wins/losses, win rate, role-specific wins and completed missions. History filter all/wins/losses. Global leaderboard with podium and ranked list.

Event	Points
Engineer win	100
Rogue win	150
Assigned mission completed	10
Successful sabotage repair	20
Match completion	10
Loss	No extra penalty
Disconnect before completion	No participation points
No points for individual votes or eliminations. Backend calculates scores; duplicate finalization cannot award points twice. Exact ranking tie-breaker and disconnect/reconnect edge cases remain to be specified and tested. Sample UI statistics are fictional.

9. Mission Control
Administrator-only read-only dashboard, professional styling consistent with game. Connected players, rooms, matches, latency, CPU, memory (if collection permitted), RDS connectivity/connections, S3 archive counts, Lambda invocations/errors/duration, win distribution, average duration, service health/error rates and sanitized system activity. Real-time player/room counts, health every 15 seconds, AWS metrics every five minutes, analytics after processing. No secrets, private emails, passwords, hidden roles or live hidden positions. No resource modification controls. Show unavailable/unknown when metrics cannot be obtained; label demo data explicitly. Memory requires additional collection such as CloudWatch Agent, subject to permissions.

10. Cloud architecture and scope guardrails
Five core services: EC2 authoritative Express/Socket.IO game backend; RDS PostgreSQL persistent accounts, matches and statistics; S3 assets and sanitized archives; Lambda S3-event analytics with idempotent handling; CloudWatch logs and metrics. Phaser/Vite browser client. Server owns outcomes, timers and interactions. Single server in-memory live rooms initially; horizontal room-aware scaling is a proposal, not a delivered capability unless implemented and tested. AWS Academy sandbox permissions must be checked before provisioning. us-east-1; use existing permitted lab roles, restricted access, private database/buckets, no secrets committed. Follow original assignment limits and handover. Optional AWS services only after permission and scope review.

11. Status and next steps
All 15 design discussion milestones approved. This consolidated document is a new handoff artifact, not yet committed. Figma production layouts, actual sprites, map collision geometry, multiplayer code, database schema, AWS permission verification, deployment and playtests remain pending. Existing local connection diagnostic is not the game. Keep optional cosmetics, ducts, lobby chat, audio and drag-and-drop behind core functionality. Team leads remain flexible: Jasmine cloud/backend, Yara game/multiplayer, Nour frontend/UI; all can contribute across areas. Verify local branch status and team changes before committing or merging. No AWS resources created by this design phase.




