"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { AlertTriangle, Camera, CameraOff, Eye, ShieldCheck, Volume2 } from "lucide-react";

type DetectionStatus = "initializing" | "monitoring" | "alert" | "no-face" | "error" | "stopped";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.17/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const LEFT_EYE = [362, 385, 387, 263, 373, 380];
const RIGHT_EYE = [33, 160, 158, 133, 153, 144];
const EAR_THRESHOLD = 0.21;
const CLOSED_EYE_ALERT_MS = 1500;

async function getCameraStream() {
  const constraints: MediaStreamConstraints[] = [
    { audio: false, video: { facingMode: { ideal: "user" }, width: { ideal: 1280 }, height: { ideal: 720 } } },
    { audio: false, video: { facingMode: { ideal: "user" } } },
    { audio: false, video: true }
  ];

  let lastError: unknown;
  for (const constraint of constraints) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraint);
    } catch (error) {
      lastError = error;
      const name = error && typeof error === "object" && "name" in error
        ? String((error as { name: unknown }).name)
        : "";
      // Retry with simpler constraints when the requested resolution/device mode
      // cannot start. Permission and missing-device errors should be shown directly.
      if (!["AbortError", "NotReadableError", "OverconstrainedError", "ConstraintNotSatisfiedError"].includes(name)) {
        throw error;
      }
      console.warn("Camera request failed; retrying with simpler constraints.", error);
    }
  }

  throw lastError instanceof Error
    ? new Error(`Unable to start the camera after trying compatible settings. ${lastError.name}: ${lastError.message}. Close other apps using the camera and try again.`)
    : new Error("Unable to start the camera. Close other apps using the camera and check macOS and Chrome camera permissions.");
}

function distance(a: {x:number;y:number}, b: {x:number;y:number}) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function calculateEar(points: Array<{x:number;y:number;z:number}>, indexes: number[]) {
  const p = indexes.map((index) => points[index]);
  return (distance(p[1], p[5]) + distance(p[2], p[4])) / (2 * distance(p[0], p[3]));
}

export default function DriverMonitoringDashboard() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const animationRef = useRef<number | null>(null);
  const closedSinceRef = useRef<number | null>(null);
  const lastAlertRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);

  const [status, setStatus] = useState<DetectionStatus>("stopped");
  const [message, setMessage] = useState("Start the camera to begin on-device monitoring.");
  const [ear, setEar] = useState<number | null>(null);
  const [closedDuration, setClosedDuration] = useState(0);
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [error, setError] = useState("");

  const playWarning = useCallback(() => {
    if (!alertEnabled || typeof window === "undefined") return;
    try {
      const AudioContextClass = window.AudioContext || (window as typeof window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioContextClass) return;
      const context = audioContextRef.current ?? new AudioContextClass();
      audioContextRef.current = context;
      if (context.state === "suspended") void context.resume();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.18, context.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.45);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.46);
    } catch (e) {
      console.warn("Audio warning unavailable", e);
    }
  }, [alertEnabled]);

  const stopCamera = useCallback(() => {
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    closedSinceRef.current = null;
    setClosedDuration(0);
    setEar(null);
    setStatus("stopped");
    setMessage("Monitoring stopped. Camera released.");
  }, []);

  const startCamera = async () => {
    setError("");
    setStatus("initializing");
    setMessage("Loading face-landmark model…");
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera API is unavailable. Open this app on localhost or HTTPS.");
      }
      // Start the webcam first so the user can immediately see the live preview.
      const stream = await getCameraStream();
      streamRef.current = stream;
      if (!videoRef.current) throw new Error("Video element is not ready.");
      const video = videoRef.current;
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;

      // Wait for the browser to attach the camera track before starting playback.
      await new Promise<void>((resolve, reject) => {
        if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
          resolve();
          return;
        }
        const timeout = window.setTimeout(() => {
          cleanup();
          reject(new Error("Camera connected, but video metadata did not arrive. Close other camera apps and retry."));
        }, 10000);
        const cleanup = () => {
          window.clearTimeout(timeout);
          video.removeEventListener("loadedmetadata", onLoaded);
          video.removeEventListener("error", onError);
        };
        const onLoaded = () => { cleanup(); resolve(); };
        const onError = () => { cleanup(); reject(new Error("The browser could not read the camera video stream.")); };
        video.addEventListener("loadedmetadata", onLoaded, { once: true });
        video.addEventListener("error", onError, { once: true });
      });
      await video.play();

      setMessage("Camera is on. Loading the face detection model…");
      const vision = await FilesetResolver.forVisionTasks(WASM_URL);

      // GPU is faster when supported. Fall back to CPU on browsers/devices
      // where the WebGL delegate cannot initialize.
      let landmarker: FaceLandmarker;
      try {
        landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false
        });
      } catch (gpuError) {
        console.warn("MediaPipe GPU delegate unavailable; retrying with CPU.", gpuError);
        landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false
        });
      }
      landmarkerRef.current = landmarker;
      setStatus("monitoring");
      setMessage("Face landmark model loaded. Keep your face visible to the camera.");

      const processFrame = () => {
        const video = videoRef.current;
        const detector = landmarkerRef.current;
        if (!video || !detector || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
          animationRef.current = requestAnimationFrame(processFrame);
          return;
        }
        const result = detector.detectForVideo(video, performance.now());
        const face = result.faceLandmarks?.[0];
        if (!face) {
          closedSinceRef.current = null;
          setEar(null);
          setClosedDuration(0);
          setStatus("no-face");
          setMessage("No face detected. Adjust lighting and camera position.");
        } else {
          const leftEar = calculateEar(face, LEFT_EYE);
          const rightEar = calculateEar(face, RIGHT_EYE);
          const currentEar = (leftEar + rightEar) / 2;
          setEar(currentEar);
          if (currentEar < EAR_THRESHOLD) {
            if (closedSinceRef.current === null) closedSinceRef.current = performance.now();
            const duration = performance.now() - closedSinceRef.current;
            setClosedDuration(duration);
            if (duration >= CLOSED_EYE_ALERT_MS) {
              setStatus("alert");
              setMessage("Drowsiness warning: eyes appear closed for an extended period.");
              if (Date.now() - lastAlertRef.current > 2500) {
                playWarning();
                lastAlertRef.current = Date.now();
              }
            } else {
              setStatus("monitoring");
              setMessage("Eyes closed. Monitoring closure duration…");
            }
          } else {
            closedSinceRef.current = null;
            setClosedDuration(0);
            setStatus("monitoring");
            setMessage("Face detected. Eye openness is being monitored.");
          }
        }
        animationRef.current = requestAnimationFrame(processFrame);
      };
      animationRef.current = requestAnimationFrame(processFrame);
    } catch (e) {
      const text = e instanceof Error ? `${e.name}: ${e.message}` : e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e);
      setError(text);
      setMessage("Detection could not start.");
      setStatus("error");
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    }
  };

  useEffect(() => () => {
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    landmarkerRef.current?.close();
    audioContextRef.current?.close();
  }, []);

  const isAlert = status === "alert";
  const statusText = status === "initializing" ? "Initializing" : status === "monitoring" ? "Monitoring" : status === "no-face" ? "Face not detected" : status === "error" ? "Error" : status === "alert" ? "Drowsiness warning" : "Stopped";

  return (
    <main className="min-h-screen bg-slate-950 text-white px-4 py-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-sm text-cyan-300 font-medium">EdgeML-Drive • On-device vision</p>
            <h1 className="text-3xl font-bold mt-1">Driver Drowsiness Detection</h1>
            <p className="text-slate-400 mt-2">Real-time face landmarks and eye-closure duration monitoring.</p>
          </div>
          <div className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${isAlert ? "bg-red-500/20 text-red-300" : "bg-slate-800 text-slate-200"}`}>
            {isAlert ? <AlertTriangle className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            {statusText}
          </div>
        </header>

        <section className="grid lg:grid-cols-[1.5fr_1fr] gap-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2"><Camera className="w-5 h-5" /> Live camera</h2>
              <span className="text-xs text-slate-400">Camera frames processed in browser</span>
            </div>
            <div className="aspect-video rounded-xl overflow-hidden bg-black relative">
              <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover -scale-x-100" />
              {status === "stopped" && <div className="absolute inset-0 grid place-items-center text-slate-400"><CameraOff className="w-12 h-12" /></div>}
              {isAlert && <div className="absolute inset-x-0 top-0 bg-red-600/90 text-center py-2 font-semibold animate-pulse">DROWSINESS WARNING</div>}
            </div>
            <div className="flex flex-wrap gap-3">
              <button onClick={startCamera} disabled={status === "initializing" || status === "monitoring" || status === "alert"} className="rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold px-5 py-3">Start Detection</button>
              <button onClick={stopCamera} disabled={status === "stopped"} className="rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 px-5 py-3">Stop Camera</button>
              <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={alertEnabled} onChange={(e) => setAlertEnabled(e.target.checked)} /> <Volume2 className="w-4 h-4" /> Sound alert</label>
            </div>
            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-5">
            <h2 className="font-semibold flex items-center gap-2"><Eye className="w-5 h-5" /> Live analysis</h2>
            <div className={`rounded-xl p-4 ${isAlert ? "bg-red-500/15 border border-red-500/40" : "bg-slate-800"}`}>
              <p className="text-xs uppercase tracking-wider text-slate-400">Detection state</p>
              <p className={`text-2xl font-bold mt-1 ${isAlert ? "text-red-300" : "text-white"}`}>{statusText}</p>
              <p className="text-sm text-slate-300 mt-2">{message}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-800 rounded-xl p-4"><p className="text-xs text-slate-400">Eye aspect ratio</p><p className="text-2xl font-semibold mt-1">{ear === null ? "—" : ear.toFixed(3)}</p></div>
              <div className="bg-slate-800 rounded-xl p-4"><p className="text-xs text-slate-400">Eyes closed</p><p className="text-2xl font-semibold mt-1">{(closedDuration / 1000).toFixed(1)}s</p></div>
            </div>
            <div className="text-xs text-slate-400 space-y-1">
              <p>EAR threshold: {EAR_THRESHOLD.toFixed(2)}</p>
              <p>Alert duration: {(CLOSED_EYE_ALERT_MS / 1000).toFixed(1)} seconds</p>
              <p>Model: MediaPipe Face Landmarker</p>
            </div>
          </div>
        </section>

        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
          <strong>Research prototype only.</strong> This heuristic is not a validated or safety-certified driver monitoring system. Lighting, glasses, camera angle and individual eye shape can affect results. Do not use it to decide whether it is safe to drive.
        </div>
      </div>
    </main>
  );
}
