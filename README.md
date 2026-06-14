# 🎵 MoodViz — AI Music Mood Visualizer

Upload any song → AI detects the mood → real-time abstract visuals react to every beat.
Draw your own shapes that animate to the music.

## ✨ Features

- **AI Mood Detection** — HuggingFace wav2vec2 model classifies emotion (happy, sad, tense, calm, energetic, melancholic)
- **Real-time Beat Visualization** — Web Audio API extracts bass/mid/high frequencies every frame
- **6 Unique Visual Styles** — Starburst, waves, frequency bars, breathing forms, and more
- **Draw Mode** — Paint shapes on screen; they pulse and scale to the beat
- **WebSocket Sync** — Live beat data streams via WebSocket for instant response
- **Zero-API Fallback** — Works offline with audio heuristics when no API key is set

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- npm 9+

### 1. Clone and install
```bash
git clone <your-repo>
cd moodviz
npm run install:all
```

### 2. Configure environment
```bash
# Backend
cp backend/.env.example backend/.env
# Edit backend/.env — add your HuggingFace key (optional but recommended)

# Frontend  
cp frontend/.env.local.example frontend/.env.local
# No changes needed for local dev
```

### 3. Run both servers
```bash
npm run dev
```

- Frontend: http://localhost:3000
- Backend: http://localhost:4000

---

## 🔑 Getting a Free HuggingFace API Key

1. Go to https://huggingface.co → Sign up (free)
2. Click your avatar → **Settings** → **Access Tokens**
3. Click **New token** → name it "moodviz" → Role: **Read**
4. Copy the key and paste into `backend/.env`:
   ```
   HUGGINGFACE_API_KEY=hf_xxxxxxxxxxxx
   ```

> **Without a key:** The app still works using audio byte analysis. It's less accurate but great for demos.

---

## 📁 Project Structure

```
moodviz/
├── frontend/               # Next.js 14 app
│   └── src/
│       ├── app/
│       │   ├── layout.tsx  # Root layout
│       │   └── page.tsx    # Main page
│       ├── components/
│       │   ├── VisualizerCanvas.tsx  # Main canvas animation
│       │   ├── DrawingCanvas.tsx     # User drawing layer
│       │   ├── AudioPlayer.tsx       # Player controls
│       │   ├── UploadZone.tsx        # File upload
│       │   └── MoodPanel.tsx         # Sidebar
│       ├── hooks/
│       │   ├── useMoodAnalysis.ts    # HuggingFace API calls
│       │   ├── useAudioAnalyzer.ts   # Web Audio API / beat detection
│       │   └── useWebSocket.ts       # WS connection
│       └── lib/
│           └── types.ts              # Types + mood palettes
│
└── backend/                # Node.js + Express + WebSocket
    └── src/
        ├── index.js         # Server, routes, WebSocket
        └── moodAnalyzer.js  # HuggingFace + fallback analysis
```

---

## 🌐 Deployment

### Production Checklist (do these before deploying)

| Item | Status | Notes |
|------|--------|-------|
| Backend has `HUGGINGFACE_API_KEY` set | ✅ if you set it | Falls back gracefully if missing |
| `FRONTEND_URL` set to your real Vercel domain | Required | Comma-separate multiple domains |
| `NODE_ENV=production` on backend | Recommended | Hides internal error details |
| Frontend `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_WS_URL` point to backend | Required | Must use `https://` / `wss://` |
| Rate limiting active (`/api/analyze`) | ✅ built-in | 15 uploads/min per IP |
| Security headers (`helmet`) | ✅ built-in | — |
| File size limit | ✅ built-in | 50MB max |

### Frontend → Vercel (free)

```bash
cd frontend
npx vercel

# In Vercel dashboard → Project → Settings → Environment Variables, add:
# NEXT_PUBLIC_API_URL = https://your-backend.up.railway.app
# NEXT_PUBLIC_WS_URL  = wss://your-backend.up.railway.app
```

> ⚠️ Important: `NEXT_PUBLIC_*` env vars are baked in at **build time**. If you change them after deploying, trigger a new deploy (Vercel → Deployments → Redeploy) for the change to take effect.

### Backend → Railway (free tier)

1. Push your repo to GitHub
2. Go to https://railway.app → **New Project** → **Deploy from GitHub**
3. Set the **Root Directory** to `/backend`
4. Add Environment Variables:
   ```
   HUGGINGFACE_API_KEY=hf_xxxxxxxxxxxx
   FRONTEND_URL=https://your-app.vercel.app
   NODE_ENV=production
   ```
   (Leave `PORT` unset — Railway sets it automatically)
5. Railway gives you a URL like `https://moodviz-backend.up.railway.app`
6. Copy that URL into your Vercel env vars (as `https://...` for API_URL and `wss://...` for WS_URL)
7. Redeploy the frontend so the new env vars take effect

### Verifying it works end-to-end

1. Open your Vercel URL
2. Open browser DevTools → Network tab → filter by "WS" — you should see a WebSocket connection to your Railway URL with status 101
3. Upload a song — the "Analyzing mood..." badge should disappear within a few seconds and a mood should appear in the sidebar
4. Check Railway logs — you should see `Analyzing: yourfile.mp3 (...)` and `Mood result: {...}`

### Common deployment issues

- **CORS error in browser console** — your `FRONTEND_URL` on Railway doesn't match your actual Vercel URL exactly (no trailing slash). Any `*.vercel.app` domain is allowed automatically, so this usually only affects custom domains.
- **WebSocket won't connect** — make sure you used `wss://` (not `ws://`) for the production WS URL, since Railway serves over HTTPS.
- **"Backend has no AI key" always shown** — `HUGGINGFACE_API_KEY` isn't set on Railway, or Railway hasn't redeployed since you added it.
- **Mood analysis instant/no network call** — this is expected! The in-browser analyzer runs even if the backend call fails or times out, so the demo never breaks.

---

## 🎨 Visual Modes by Mood

| Mood | Visual Style | Colors |
|------|-------------|--------|
| Happy | Starburst radial lines | Amber + Yellow |
| Energetic | Fast starburst + particles | Pink + Orange |
| Sad | Slow sine waves | Blue + Indigo |
| Melancholic | Deep waves + drift | Purple + Violet |
| Tense | Frequency bars + lightning | Red + Coral |
| Calm | Breathing Lissajous form | Teal + Mint |

---

## 🏆 Hackathon Tips

1. **Demo song list:** Prepare one happy song, one sad song, one tense song
2. **Show the mood JSON** — open the panel to reveal AI confidence scores
3. **Draw Mode** is your wow factor — let judges draw on screen!
4. **Backup plan:** The mood override buttons work without any upload
5. **Record a 60s video** before presenting — if live demo fails, play the video

---

## 🔧 Extending the Project

- **Add Spotify integration** — use Spotify Web API to auto-fetch mood for any track
- **Multi-user mode** — WebSocket already supports broadcasting; add room codes
- **Save visual art** — add canvas.toBlob() to let users download their creation
- **BPM display** — add BPM estimation from beat intervals in useAudioAnalyzer
- **Liveblocks sync** — replace custom WS with Liveblocks for real-time collaboration

---

## 📄 License

MIT — free to use, modify, and ship.
