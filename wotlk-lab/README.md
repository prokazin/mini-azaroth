# Browser WotLK Lab — v0.1
Local interoperability experiment, not a public WoW realm. The previous Mini-Azeroth app is unchanged.

## Dependencies
- Node.js 22+, npm 10+, Git.
- Lawfully obtained WoW 3.3.5a build 12340, with Data directory and ruRU archives.
- Installed TSWoW, its built dataset, matching TrinityCore source and a configured running auth/world server. Follow https://github.com/tswow/tswow for core installation.
- Original web client code: https://github.com/MrGreenCheezz/tswow-web-client (see its LICENSE and NOTICE.md). The bootstrap downloads the upstream code; game assets are not included here.

## Local preparation
From a fresh working directory, copy setup.mjs and run:
```
node setup.mjs "C:/Games/WoW-3.3.5a" "C:/tswow/tswow-install" "C:/tswow/tswow/cores/TrinityCore"
```
The script clones upstream, prints its commit SHA, creates a loopback-only .env, installs dependencies, runs the upstream configuration check, generates local data and extracts the initial assets. It will not overwrite an existing clone. If an intermediate step fails, inspect the output and resume the relevant upstream commands in local-webclient.

Start your configured authserver and worldserver; create a local test account using your core's administrative console. In two separate terminals in local-webclient:
```
npm run gateway
npm run dev
```
Open http://127.0.0.1:5173/ on the same host. Auth uses port 3724, world uses 8085; gateway uses 8090. The game language must match the installed archives and core data.

## Acceptance checks (not executed yet)
1. Doctor passes; auth and world are reachable.
2. Actual browser login with a test account; character selection and entry into world.
3. Render terrain/models and move character; confirm real server state.
4. Save/reconnect; verify progress is preserved.
5. For a separately authorized private mobile test, configure HTTPS/WSS, narrow allowed origins, and test Safari WebGL and input. Never expose the development gateway or client-derived data publicly without appropriate rights and security review.

## Deployment constraints
Cloudflare Workers can front HTTP/WSS traffic, but the upstream Node gateway requires a persistent host with local file access, and TrinityCore/MySQL need a persistent server. No cloud instance, credentials, registrations or paid services have been provisioned. Do not commit .env, client archives, generated game data or passwords. Public redistribution of original game assets requires authorization. Public account registration is disabled in this lab.
