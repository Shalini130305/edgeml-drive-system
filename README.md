# EdgeML-Drive — Live Driver Drowsiness Detection

**Open the app locally:** [http://localhost:3004](http://localhost:3004)

Start the application with `npm run dev` and keep the Terminal window running. The development server is configured to use port **3004**.

A Next.js web application for a browser-based driver drowsiness research prototype. It opens your webcam after you select **Start Detection** and grant camera permission. MediaPipe Face Landmarker tracks facial landmarks, and the app calculates Eye Aspect Ratio (EAR) to raise an alert when eye closure remains below the configured threshold for the configured duration.

> This is an educational prototype, not a safety-certified driver monitoring system. Do not rely on it for driving decisions.

## Quick local access

- **Frontend:** http://localhost:3004
- **Start camera:** Open the app, select **Start Detection**, and allow camera access in your browser.
- **Stop camera:** Select **Stop Camera** to release the webcam.
- **Backend:** Face landmark processing runs in the browser. A small Next.js API (same app) provides `/api/health` and session/event persistence — see *API and database* below.

The localhost link works only on the Mac running the development server. It is not a public website link and will not open for other GitHub visitors.

## Run locally on your Mac

### Requirements
- Node.js 18 or later
- npm
- Built-in or USB webcam
- Internet access for the first MediaPipe WASM/model download

### Start the application

```bash
git clone https://github.com/Shalini130305/edgeml-drive-system.git
cd edgeml-drive-system
npm install
npm run dev
```

Open **http://localhost:3004**. Keep Terminal running while using the app. Press `Ctrl + C` to stop the development server.

If you already cloned the repository:

```bash
cd /path/to/edgeml-drive-system
git pull origin main
npm install
npm run dev
```

The `dev` script pins Next.js to port 3004. If port 3004 is already occupied, stop the other process using it before starting this app.

## Start camera and use live detection

1. Open http://localhost:3004 in Chrome or another supported browser.
2. Select **Start Detection**.
3. When the browser asks for camera permission, choose **Allow**.
4. Face the camera in reasonable lighting.
5. Watch the live face/eye measurements and drowsiness warning status.
6. Select **Stop Camera** when finished.

Camera permission is required. If access was previously denied, open the browser's site settings for localhost, allow camera access, and reload the page.

## Face model compatibility

The app uses the pinned `@mediapipe/tasks-vision` **0.10.17** package and loads its matching WASM runtime from jsDelivr. The runtime and JavaScript package versions must match. The app attempts GPU acceleration first and automatically falls back to the CPU delegate if GPU initialization is unavailable. The first model load requires an internet connection to download the MediaPipe runtime and face-landmarker model.

## How detection works

1. The user starts the camera and grants browser permission.
2. MediaPipe Face Landmarker loads its WASM runtime and face-landmark model.
3. Webcam frames are processed in the browser and eye landmark coordinates are read.
4. Eye Aspect Ratio (EAR) is calculated for both eyes and averaged.
5. If EAR remains below the configured heuristic threshold for the configured duration, the interface raises a drowsiness warning and can play a short tone.
6. Mouth Aspect Ratio (MAR, inner-lip height ÷ mouth width) is monitored the same way: a wide-open mouth sustained past the yawn duration raises a yawning warning.
7. Thresholds (EAR, MAR, alert duration) are adjustable in the dashboard, and completed sessions/events are saved via the API when reachable.

Default prototype settings in `src/components/DriverMonitoringDashboard.tsx`:
- EAR threshold: 0.21
- Eye-closure warning duration: 1.5 seconds
- Sound warning: enabled by default

These are initial heuristics, not medically or scientifically validated thresholds. Results may vary with camera placement, lighting, glasses, face geometry, and frame rate.

## Privacy

- Camera access is requested only after the user presses **Start Detection** and grants permission.
- Webcam frames are processed in the browser; this application does not upload them to an application server.
- MediaPipe WASM and model assets are downloaded from public CDN / Google-hosted URLs on first use.
- Selecting **Stop Camera** releases the webcam stream.
- The application does not store camera footage.
- No login, API key, or backend authentication is required for this local demo.

## Limitations and safety

This is an educational/research prototype using face landmarks and a simple EAR heuristic. It is not a trained, validated drowsiness classifier and is not safety-certified. False positives and false negatives are possible. It does not measure sleepiness directly and must not be used as the sole basis for driving decisions. Validate on representative datasets and real-world conditions before any safety-related deployment.

## Troubleshooting

- **Camera blocked:** allow camera access for localhost in Chrome site settings and in macOS System Settings → Privacy & Security → Camera, then reload.
- **Camera startup timeout / AbortError:** close FaceTime, Zoom, Meet and other apps using the webcam. The app retries camera startup with simpler video constraints if the preferred resolution cannot initialize. If it still fails, quit and reopen Chrome and check that the built-in/USB camera works in another app.
- **No face detected:** improve lighting, face the camera, and remove obstructions.
- **Model fails to load / WASM 404:** confirm `package.json` pins `@mediapipe/tasks-vision` to `0.10.17`; the component must load the matching `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.17/wasm` runtime. Run `npm install` after pulling the latest `main`, then restart the dev server.
- **Port 3004 already in use:** stop the other development server using port 3004, then run `npm run dev` again.
- **Dependency issue:** run `npm install` after pulling the latest `main` branch.

## Technology

- Next.js 15
- React 19
- TypeScript
- MediaPipe Tasks Vision Face Landmarker
- Browser MediaDevices API
- Web Audio API

## Development commands

```bash
npm install
npm run dev
npm run build
npm run start
```

## Quick Summary

| Item | Current setup |
|---|---|
| Run project | `npm run dev` |
| Local frontend | http://localhost:3004 |
| Camera | Start Detection → Allow camera |
| Stop camera | Stop Camera |
| Detection | MediaPipe Face Landmarker + EAR heuristic |
| Backend | Next.js API routes in the same app (`/api/health`, `/api/sessions`, …) |
| Database | PostgreSQL via `DATABASE_URL` (tables auto-created); in-memory fallback for local dev |
| Build check | `npm run build` |

**Important:** Keep the development server running in Terminal. The localhost link is available only on the Mac running the app; it is not a public deployment link.

## API and database

The same Next.js app serves a small REST API (no separate backend service needed):

| Endpoint | Description |
|---|---|
| `GET /api/health` | App status, persistence kind (`postgres`/`memory`), database reachability, timestamp |
| `POST /api/sessions` | Create a monitoring session (`earThreshold`, `alertDurationMs`, `marThreshold`) |
| `GET /api/sessions?limit=20` | Recent sessions |
| `GET /api/sessions/:id` / `PATCH /api/sessions/:id` | Fetch a session / end it with alert+yawn counts |
| `GET`/`POST /api/sessions/:id/events` | List / record detection events (`drowsiness_alert`, `eye_closure`, `yawn`, `no_face`) |

Persistence: if `DATABASE_URL` (PostgreSQL) is set, sessions/events are stored in
`driver_sessions` / `detection_events` (schema: `db/schema.sql`, auto-created on first use).
If it is not set, a temporary in-memory store is used for local development —
`/api/health` reports `persistence: "memory"` and data is lost on restart. Only numeric
metrics are stored, never webcam frames or images. If the API is unreachable the
dashboard still runs detection and keeps session history on the device (localStorage).

### Environment variables

See `.env.example`. Summary:

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Production: yes | PostgreSQL connection string (secret — Vercel/Render settings only) |
| `NEXT_PUBLIC_API_BASE_URL` | No | Base URL if the API is deployed separately; empty = same origin |
| `ALLOWED_ORIGINS` | No | Comma-separated CORS origins for cross-origin API calls |

## Deployment

**Recommended: Vercel (frontend + API) + Neon Postgres.**

1. Create a free Neon Postgres database and copy its connection string.
2. In Vercel, import this GitHub repository (root directory = repo root, framework = Next.js;
   `vercel.json` already sets build/install commands).
3. Set `DATABASE_URL` in Vercel project environment variables (Production + Preview).
   Optionally set `ALLOWED_ORIGINS` to your Vercel domain.
4. Deploy. Preview deployments are created per branch/PR automatically.
5. Verify: open the site (HTTPS enables webcam permission), call `/api/health`
   (expect `persistence: "postgres"`, `database: "ok"`), start the camera, and check
   that a session appears in *Session history*.

**Alternative host: Render.** `render.yaml` defines a single Node web service running
this same app (`npm install && npm run build`, `npm start`, health check `/api/health`).
Set `DATABASE_URL` and `ALLOWED_ORIGINS` in the Render dashboard. If you deploy the API
on Render, set `NEXT_PUBLIC_API_BASE_URL=https://<your-service>.onrender.com` on the frontend.

After any deployment, redeploy by merging to `main` (production) or pushing a branch
(preview). Run `npm run typecheck && npm run lint && npm run build` before merging —
CI (`.github/workflows/ci.yml`) runs the same checks on every push/PR.
