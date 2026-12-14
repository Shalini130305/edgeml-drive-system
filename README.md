# EdgeML-Drive X — Driver Drowsiness Monitoring

A Next.js web interface for an EdgeML driver-monitoring prototype. The browser can display a live webcam preview after you grant camera permission. **The current repository does not yet include an integrated trained drowsiness model for real camera-based inference.** Eye, head-position, emotion, biometric and model-performance values shown in the prototype are illustrative placeholders and must not be treated as safety measurements.

## Quick local access

<details>
<summary><strong>Open EdgeML-Drive X on your Mac</strong></summary>

When the development server is running (`npm run dev`), open this link:

**[▶ Open EdgeML-Drive X — http://localhost:3000](http://localhost:3000)**

This is a local-only link. It works on the same Mac where the Next.js development server is running; it is not a public website link and will not open for other GitHub visitors.

</details>

## Run locally on your Mac

### 1. Requirements
- Node.js 18 or later
- npm
- A webcam (built-in or USB)

### 2. Start the application
Open Terminal and run:

```bash
git clone https://github.com/Shalini130305/edgeml-drive-system.git
cd edgeml-drive-system
npm install
npm run dev
```

Open the local application:

**[▶ Open EdgeML-Drive X — http://localhost:3000](http://localhost:3000)**

Keep the Terminal window running while using the app. Press `Ctrl + C` to stop the development server.

### 3. Enable the webcam
1. Open the app at `http://localhost:3000`.
2. Navigate to **Live Demo → Driver Monitoring Dashboard**.
3. Select **Start Camera**.
4. Allow camera access in your browser when prompted.
5. Select **Stop Camera** to release the webcam.

Camera access normally requires localhost or HTTPS. If permission was denied, update the browser's site settings and reload the page.

## What is live, and what is not?

| Capability | Current status |
|---|---|
| Browser webcam preview | Live after permission is granted |
| Camera start/stop and stream cleanup | Implemented |
| Actual face landmark detection | Not integrated |
| Actual eye-closure / EAR analysis | Not integrated |
| Actual drowsiness classification from webcam | Not integrated |
| Emotion, biometric and federated-learning panels | Demonstration/simulated UI; not physical sensor or model output |

The live camera box is a preview guide, not a computer-vision detection result. No drowsiness score or alert from this UI should be used to make driving decisions.

## Next implementation milestone for true live AI detection

To make this a genuine live drowsiness detector, integrate a browser-compatible face-landmark model (for example, MediaPipe Face Landmarker), calculate eye aspect ratio / eye-closure duration and optionally head-pose indicators from landmarks, smooth predictions over time, and trigger a clear warning only after validated thresholds. Evaluate on representative datasets and real-world lighting conditions before making accuracy claims or using it for safety-critical decisions.

## Technology
- Next.js 15 / React 19
- TypeScript
- Tailwind CSS
- Recharts and Lucide icons

## Privacy
The camera stream is requested by the browser only after the user presses **Start Camera** and grants permission. Stop the camera when finished. The current frontend preview does not upload webcam frames to a server.

## Development commands

```bash
npm run dev
npm run build
npm run start
```

## Dependency installation note

The project manifest has been cleaned up to remove unused `autumn-js` and `better-auth` packages. They were not referenced by the application source and caused npm's peer-dependency resolver to fail (`autumn-js` required a newer `better-auth` peer version).

Use the standard install command; do not use `--force` or `--legacy-peer-deps`:

```bash
npm install
npm run dev
```

If you cloned the repository before this fix, pull the latest changes first:

```bash
git pull origin main
```

If a previous failed install left a partial `node_modules` folder, remove only that generated folder and reinstall:

```bash
rm -rf node_modules
npm install
```

The lockfile may be refreshed by `npm install` to match the current manifest. Do not delete your source files.

---

## Quick Summary

**Run the project:** `npm run dev`

**Open the local application:** [▶ http://localhost:3000](http://localhost:3000)

**Important:** Keep the development server running in Terminal. This localhost link works only on the Mac running the app; it is not a public deployment link.
