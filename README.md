# EdgeML-Drive — Live Driver Drowsiness Detection

A Next.js application that runs a browser-based driver drowsiness research prototype using the webcam and MediaPipe Face Landmarker.

## Run locally on macOS

Requirements: Node.js 18+, npm, and a webcam.

```bash
git clone https://github.com/Shalini130305/edgeml-drive-system.git
cd edgeml-drive-system
npm install
npm run dev
```

Open **http://localhost:3004** in your browser. Keep the terminal process running. Press Ctrl+C to stop. If that port is already occupied, Next.js will print the alternate port to use.

If you already cloned the repository:

```bash
cd /path/to/edgeml-drive-system
git pull origin feature/live-drowsiness-detection
npm install
npm run dev
```

## How detection works

1. The user explicitly starts the camera and grants browser permission.
2. MediaPipe Face Landmarker loads its WASM runtime and face-landmark model.
3. The browser processes webcam frames locally and reads the eye landmark coordinates.
4. Eye Aspect Ratio (EAR) is calculated for both eyes and averaged.
5. When EAR remains below a configurable heuristic threshold for the configured duration, the interface raises a drowsiness warning and optionally plays a short tone.

Default prototype settings in `src/components/DriverMonitoringDashboard.tsx`:
- EAR threshold: 0.21
- Eye-closure warning duration: 1.5 seconds
- Sound warning: enabled by default

These are starting heuristics, not medically or scientifically validated thresholds. They may need calibration for camera placement, lighting, glasses, face geometry and frame rate.

## Privacy and credentials

- No login, API key, access token, or backend authentication is required for this local demo.
- Camera access is requested only after the user presses Start Detection.
- Webcam frames are processed in the browser; this application does not upload them to an application server.
- The MediaPipe WASM runtime and model are downloaded from public CDN / Google-hosted model URLs on first use; internet access is needed for the initial model load.
- Stop Camera releases the webcam stream.
- No camera footage is stored by this application.

## Limitations and safety

This is an educational/research prototype using face landmarks and a simple EAR heuristic, not a trained drowsiness classifier and not a safety-certified driver monitoring system. False positives and false negatives are possible. It does not measure sleepiness directly and must not be used as the sole basis for driving decisions. Validate on representative data and under real-world conditions before any safety-related deployment.

## Troubleshooting

- **Camera blocked:** allow camera access for localhost in browser site settings and reload.
- **No face detected:** improve lighting, face the camera, and remove obstructions.
- **Model fails to load:** check internet access and reload; the model/WASM assets are fetched on demand.
- **Port 3004 busy:** use the alternate localhost port printed by Next.js.
- **Dependency mismatch:** run `npm install` after pulling the branch.

## Technology

- Next.js 15 / React 19 / TypeScript
- MediaPipe Tasks Vision Face Landmarker
- Browser MediaDevices API and Web Audio API

## Local development links

## Local development links and current run summary

The frontend's current local development URL is:

- **Frontend:** http://localhost:3004
- **Local network:** http://192.168.1.2:3004

> **Note:** These are temporary development URLs, not public deployment links. They work only while `npm run dev` is running. Use **http://localhost:3004** for the current setup. If the port is occupied, use the alternate URL printed by Next.js. The current EdgeML-Drive demo does not require a separate application backend: webcam processing and MediaPipe inference run in the browser.

### Current project summary
- Frontend framework: Next.js 15 / React 19 / TypeScript
- Live detection: MediaPipe Face Landmarker with Eye Aspect Ratio (EAR) heuristic
- Frontend URL for this local run: http://localhost:3004
- Network URL for this local run: http://192.168.1.2:3004
- Backend: Not required for this browser-based prototype
- Start command: `npm run dev`
- Install command: `npm install`
- Build check: `npm run build`
