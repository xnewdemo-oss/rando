# Rando — random video, audio and text chat

React + Vite + Tailwind + Framer Motion frontend, Node + Express + Socket.IO backend, native WebRTC.

## Run locally
```bash
cd server && cp .env.example .env && npm i && npm run dev     # :4000
cd client && cp .env.example .env && npm i && npm run dev      # :5173
```
Open two tabs (or two devices on the same Wi-Fi). Camera/mic need `localhost` or HTTPS.

## Deploy
- **Backend (Render/Railway):** root `server`, start `npm start`, set `CLIENT_ORIGIN` to your frontend URL.
- **Frontend (Vercel/Netlify):** root `client`, build `npm run build`, output `dist`, set `VITE_SERVER_URL` to the backend URL.
- **TURN:** STUN alone fails on strict networks. Add a TURN server (Twilio, Metered, or coturn) via `VITE_TURN_URL/USER/CRED`.

## Keyboard shortcuts
Esc stop · Space/N next · M mute · V camera

## Notes
- The queue is in server memory, so run a single backend instance (use the Socket.IO Redis adapter to scale).
- Reports are logged server-side and block that user for the sender's session. Wire `console.log` in `server/index.js` to real moderation before going public.
- Add 192/512 px PNG icons to `client/public` for the best PWA install prompt.
