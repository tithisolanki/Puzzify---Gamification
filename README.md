# Puzzify

A competitive multiplayer tile-swap puzzle game. Solo play, public matchmaking, private rooms,
three modes (Normal, Fog-of-War, Solver vs Saboteur), powerups, a daily spin and a shop.

It is two programs:

| Part | What | Where it runs |
|---|---|---|
| Frontend | Next.js app (`src/`) | `npm run dev` / `npm start`, port 3000 |
| Game server | Socket.IO server (`server.js`) for multiplayer | `npm run server`, port 3001 |

Solo play only needs the frontend. Multiplayer needs both.

## Run locally

```bash
npm install
npm run server   # terminal 1: game server on :3001
npm run dev      # terminal 2: app on http://localhost:3000
```

To play from a phone on the same Wi-Fi, open `http://<your-LAN-IP>:3000` and start the dev
server with `DEV_ORIGINS=<your-LAN-IP> npm run dev`. The camera feature only works on
`localhost` or over HTTPS (a browser rule).

## Deploy

Vercel cannot run `server.js` (it needs a long-running process), so host the two parts separately:

1. **Game server** on Render, Railway or Fly.io:
   - Start command: `npm install && npm run server` (Render: build `npm install`, start `npm run server`)
   - Env: `CLIENT_ORIGIN=https://<your-frontend-domain>`
   - The host sets `PORT`. Check `https://<server-domain>/health` returns `{"ok":true}`.
2. **Frontend** on Vercel (or Netlify):
   - Env: `NEXT_PUBLIC_SOCKET_URL=https://<your-server-domain>`
   - Redeploy after changing it (it is baked in at build time).

See `.env.example` for every setting.

Notes:
- Matches and rooms live in the server's memory: a restart (or a free tier going to sleep) ends them.
- Coins, powerups and scores are stored in the browser's `localStorage`, so players can edit them.
  Fine for a demo; a real game would keep them on the server.
