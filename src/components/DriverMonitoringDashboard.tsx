"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { AlertTriangle, Camera, CameraOff, Eye, ShieldCheck, Volume2, History } from "lucide-react";

type DetectionStatus = "initializing" | "monitoring" | "alert" | "yawn" | "no-face" | "error" | "stopped";
type HistoryEntry = {
  id: string;
  startedAt: string;
  endedAt: string | null;
  alertCount: number;
  yawnCount: number;
  source: "server" | "device";
};

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.17/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const LEFT_EYE = [362, 385, 387, 263, 373, 380];
const RIGHT_EYE = [33, 160, 158, 133, 153, 144];
// Mouth Aspect Ratio: inner-lip height (13→14) over mouth width (61→291).
const MOUTH_TOP = 13, MOUTH_BOTTOM = 14, MOUTH_LEFT = 61, MOUTH_RIGHT = 291;
const CLOSED_EYE_ALERT_MS = 1500;
const YAWN_ALERT_MS = 1500;
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
const LOCAL_HISTORY_KEY = "edgeml-sessions";

async function apiFetch(path: string, init?: RequestInit) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null; // backend optional at runtime; camera detection must not depend on it
  }
}

function loadLocalHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_HISTORY_KEY);
    const parsed = raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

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
      if (!["AbortError", "NotReadableError", "OverconstrainedError", "ConstraintNotSatisfiedError"].includes(name)) {
        throw error;
      }
      console.warn("Camera request failed; retrying with simpler constraints.", error);
    }
  }

  throw lastError instanceof Error
    ? new Error(`Unable to start the camera after trying compatible settings. ${lastError.name}: ${lastError.message}. Close other apps using the camera and try again.`)
    : new Error("Unable to start the camera. Close other apps using the camera and check camera permissions.");
}

function distance(a: {x:number;y:number}, b: {x:number;y:number}) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function calculateEar(points: Array<{x:number;y:number;z:number}>, indexes: number[]) {
  const p = indexes.map((index) => points[index]);
  return (distance(p[1], p[5]) + distance(p[2], p[4])) / (2 * distance(p[0], p[3]));
}

function calculateMar(points: Array<{x:number;y:number;z:number}>) {
  const width = distance(points[MOUTH_LEFT], points[MOUTH_RIGHT]);
  return width > 0 ? distance(points[MOUTH_TOP], points[MOUTH_BOTTOM]) / width : 0;
}

export default function DriverMonitoringDashboard() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const animationRef = useRef<number | null>(null);
  const closedSinceRef = useRef<number | null>(null);
  const yawningSinceRef = useRef<number | null>(null);
  const alertActiveRef = useRef(false);
  const yawnActiveRef = useRef(false);
  const lastAlertRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const sessionStartRef = useRef<number | null>(null);
  const alertCountRef = useRef(0);
  const yawnCountRef = useRef(0);
  const fpsFramesRef = useRef(0);
  const fpsWindowStartRef = useRef(0);
  // Thresholds live in refs so sliders update the running detection loop live.
  const earThresholdRef = useRef(0.21);
  const marThresholdRef = useRef(0.6);
  const alertDurationRef = useRef(CLOSED_EYE_ALERT_MS);

  const [status, setStatus] = useState<DetectionStatus>("stopped");
  const [message, setMessage] = useState("Start the camera to begin on-device monitoring.");
  const [ear, setEar] = useState<number | null>(null);
  const [mar, setMar] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [fps, setFps] = useState(0);
  const [closedDuration, setClosedDuration] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [earThreshold, setEarThreshold] = useState(0.21);
  const [marThreshold, setMarThreshold] = useState(0.6);
  const [alertDurationSec, setAlertDurationSec] = useState(CLOSED_EYE_ALERT_MS / 1000);
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => { earThresholdRef.current = earThreshold; }, [earThreshold]);
  useEffect(() => { marThresholdRef.current = marThreshold; }, [marThreshold]);
  useEffect(() => { alertDurationRef.current = Math.round(alertDurationSec * 1000); }, [alertDurationSec]);

  const refreshHistory = useCallback(async () => {
    const data = await apiFetch("/api/sessions?limit=10");
    const server = (data?.sessions as Array<Record<string, unknown>> | undefined) ?? [];
    if (server.length > 0) {
      setHistory(server.map((s) => ({
        id: String(s.id), startedAt: String(s.startedAt),
        endedAt: (s.endedAt as string | null) ?? null,
        alertCount: Number(s.alertCount ?? 0), yawnCount: Number(s.yawnCount ?? 0),
        source: "server" as const,
      })));
    } else {
      setHistory(loadLocalHistory());
    }
  }, []);

  useEffect(() => { void refreshHistory(); }, [refreshHistory]);

  // Session elapsed timer.
  useEffect(() => {
    if (!sessionStartRef.current) return;
    const t = window.setInterval(() => {
      if (sessionStartRef.current) setElapsed(Date.now() - sessionStartRef.current);
    }, 500);
    return () => window.clearInterval(t);
  }, [status]);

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

  const recordEvent = useCallback((type: "drowsiness_alert" | "yawn", payload: {
    ear: number | null; mar: number | null; confidence: number | null; durationMs: number;
  }) => {
    if (type === "drowsiness_alert") alertCountRef.current++;
    if (type === "yawn") yawnCountRef.current++;
    const id = sessionIdRef.current;
    if (id) void apiFetch(`/api/sessions/${id}/events`, { method: "POST", body: JSON.stringify({ type, ...payload }) });
  }, []);

  const finishSession = useCallback(async () => {
    const id = sessionIdRef.current;
    const startedAt = sessionStartRef.current ? new Date(sessionStartRef.current).toISOString() : new Date().toISOString();
    const summary: HistoryEntry = {
      id: id ?? crypto.randomUUID(), startedAt, endedAt: new Date().toISOString(),
      alertCount: alertCountRef.current, yawnCount: yawnCountRef.current, source: "device",
    };
    // Always keep a device-local copy; server copy is attempted when reachable.
    try {
      const entries = [summary, ...loadLocalHistory()].slice(0, 20);
      localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(entries));
    } catch { /* storage unavailable */ }
    if (id) {
      await apiFetch(`/api/sessions/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ alertCount: alertCountRef.current, yawnCount: yawnCountRef.current }),
      });
    }
    sessionIdRef.current = null;
    sessionStartRef.current = null;
    alertCountRef.current = 0;
    yawnCountRef.current = 0;
    setElapsed(0);
    await refreshHistory();
  }, [refreshHistory]);

  const stopCamera = useCallback(() => {
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    closedSinceRef.current = null;
    yawningSinceRef.current = null;
    alertActiveRef.current = false;
    yawnActiveRef.current = false;
    setClosedDuration(0);
    setEar(null);
    setMar(null);
    setConfidence(null);
    setFps(0);
    setStatus("stopped");
    setMessage("Monitoring stopped. Camera released.");
    if (sessionIdRef.current) void finishSession();
  }, [finishSession]);

  const startCamera = async () => {
    setError("");
    setStatus("initializing");
    setMessage("Loading face-landmark model…");
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera API is unavailable. Open this app on localhost or HTTPS.");
      }
      const stream = await getCameraStream();
      streamRef.current = stream;
      if (!videoRef.current) throw new Error("Video element is not ready.");
      const video = videoRef.current;
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;

      await new Promise<void>((resolve, reject) => {
        if (video.readyState >= HTMLMediaElement.HAVE_METADATA) { resolve(); return; }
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

      let landmarker: FaceLandmarker;
      try {
        landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: false
        });
      } catch (gpuError) {
        console.warn("MediaPipe GPU delegate unavailable; retrying with CPU.", gpuError);
        landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: false
        });
      }
      landmarkerRef.current = landmarker;
      setStatus("monitoring");
      setMessage("Face landmark model loaded. Keep your face visible to the camera.");

      // Session persistence is best-effort: detection never depends on the API.
      sessionStartRef.current = Date.now();
      alertCountRef.current = 0;
      yawnCountRef.current = 0;
      const created = await apiFetch("/api/sessions", {
        method: "POST",
        body: JSON.stringify({
          earThreshold: earThresholdRef.current,
          alertDurationMs: alertDurationRef.current,
          marThreshold: marThresholdRef.current,
        }),
      });
      sessionIdRef.current = (created?.session as { id?: string } | undefined)?.id ?? null;
      fpsFramesRef.current = 0;
      fpsWindowStartRef.current = performance.now();

      const processFrame = () => {
        const video = videoRef.current;
        const detector = landmarkerRef.current;
        if (!video || !detector || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
          animationRef.current = requestAnimationFrame(processFrame);
          return;
        }
        const now = performance.now();
        fpsFramesRef.current++;
        if (now - fpsWindowStartRef.current >= 500) {
          setFps(Math.round((fpsFramesRef.current * 1000) / (now - fpsWindowStartRef.current)));
          fpsFramesRef.current = 0;
          fpsWindowStartRef.current = now;
        }
        let result: ReturnType<FaceLandmarker["detectForVideo"]>;
        try {
          result = detector.detectForVideo(video, now);
        } catch {
          animationRef.current = requestAnimationFrame(processFrame);
          return;
        }
        const face = result.faceLandmarks?.[0];
        if (!face) {
          closedSinceRef.current = null;
          yawningSinceRef.current = null;
          alertActiveRef.current = false;
          yawnActiveRef.current = false;
          setEar(null);
          setMar(null);
          setConfidence(null);
          setClosedDuration(0);
          setStatus("no-face");
          setMessage("No face detected. Adjust lighting and camera position.");
        } else {
          const leftEar = calculateEar(face, LEFT_EYE);
          const rightEar = calculateEar(face, RIGHT_EYE);
          const currentEar = (leftEar + rightEar) / 2;
          const currentMar = calculateMar(face);
          const blink = result.faceBlendshapes?.[0]?.categories.find(
            (c) => c.categoryName === "eyeBlinkLeft" || c.categoryName === "eyeBlinkRight",
          );
          const currentConfidence = blink ? blink.score : null;
          setEar(currentEar);
          setMar(currentMar);
          setConfidence(currentConfidence);

          // Eye closure / drowsiness.
          let alert = false;
          if (currentEar < earThresholdRef.current) {
            if (closedSinceRef.current === null) closedSinceRef.current = now;
            const duration = now - closedSinceRef.current;
            setClosedDuration(duration);
            if (duration >= alertDurationRef.current) {
              alert = true;
              if (!alertActiveRef.current) {
                alertActiveRef.current = true;
                recordEvent("drowsiness_alert", { ear: currentEar, mar: currentMar, confidence: currentConfidence, durationMs: Math.round(duration) });
              }
              if (Date.now() - lastAlertRef.current > 2500) {
                playWarning();
                lastAlertRef.current = Date.now();
              }
            }
          } else {
            closedSinceRef.current = null;
            setClosedDuration(0);
            alertActiveRef.current = false;
          }

          // Yawning (sustained wide mouth opening).
          let yawning = false;
          if (currentMar > marThresholdRef.current) {
            if (yawningSinceRef.current === null) yawningSinceRef.current = now;
            const duration = now - yawningSinceRef.current;
            if (duration >= YAWN_ALERT_MS) {
              yawning = true;
              if (!yawnActiveRef.current) {
                yawnActiveRef.current = true;
                recordEvent("yawn", { ear: currentEar, mar: currentMar, confidence: currentConfidence, durationMs: Math.round(duration) });
              }
            }
          } else {
            yawningSinceRef.current = null;
            yawnActiveRef.current = false;
          }

          if (alert) {
            setStatus("alert");
            setMessage("Drowsiness warning: eyes appear closed for an extended period.");
          } else if (yawning) {
            setStatus("yawn");
            setMessage("Yawning detected: mouth has been wide open for an extended period.");
          } else if (currentEar < earThresholdRef.current) {
            setStatus("monitoring");
            setMessage("Eyes closed. Monitoring closure duration…");
          } else {
            setStatus("monitoring");
            setMessage("Face detected. Eye and mouth openness are being monitored.");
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
      if (sessionIdRef.current) void finishSession();
    }
  };

  useEffect(() => () => {
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    landmarkerRef.current?.close();
    audioContextRef.current?.close();
  }, []);

  const isAlert = status === "alert";
  const isRunning = status === "monitoring" || status === "alert" || status === "yawn" || status === "no-face";
  const statusText = status === "initializing" ? "Initializing" : status === "monitoring" ? "Monitoring" : status === "no-face" ? "Face not detected" : status === "error" ? "Error" : status === "alert" ? "Drowsiness warning" : status === "yawn" ? "Yawning detected" : "Stopped";
  const fmtDuration = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;

  const numberInput = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";

  return (
    <main className="min-h-screen bg-background text-foreground px-4 py-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-sm text-cyan-600 dark:text-cyan-300 font-medium">EdgeML-Drive • On-device vision</p>
            <h1 className="text-3xl font-bold mt-1">Driver Drowsiness Detection</h1>
            <p className="text-muted-foreground mt-2">Real-time face landmarks, eye-closure duration and yawning monitoring.</p>
          </div>
          <div className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${isAlert ? "bg-red-500/20 text-red-700 dark:text-red-300" : "bg-muted text-foreground"}`}>
            {isAlert ? <AlertTriangle className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            {statusText}
          </div>
        </header>

        <section className="grid lg:grid-cols-[1.5fr_1fr] gap-6">
          <div className="rounded-2xl border border-border bg-card text-card-foreground p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2"><Camera className="w-5 h-5" /> Live camera</h2>
              <span className="text-xs text-muted-foreground">Camera frames processed in browser</span>
            </div>
            <div className="aspect-video rounded-xl overflow-hidden bg-black relative">
              <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover -scale-x-100" />
              {status === "stopped" && <div className="absolute inset-0 grid place-items-center text-slate-400"><CameraOff className="w-12 h-12" /></div>}
              {isAlert && <div className="absolute inset-x-0 top-0 bg-red-600/90 text-center py-2 font-semibold animate-pulse text-white">DROWSINESS WARNING</div>}
              {status === "yawn" && <div className="absolute inset-x-0 top-0 bg-amber-500/90 text-center py-2 font-semibold text-white">YAWNING DETECTED</div>}
            </div>
            <div className="flex flex-wrap gap-3 items-center">
              <button onClick={startCamera} disabled={status === "initializing" || isRunning} className="rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold px-5 py-3">Start Detection</button>
              <button onClick={stopCamera} disabled={!isRunning && status !== "initializing"} className="rounded-lg bg-muted hover:bg-muted/70 disabled:opacity-50 px-5 py-3">Stop Camera</button>
              <label className="flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={alertEnabled} onChange={(e) => setAlertEnabled(e.target.checked)} /> <Volume2 className="w-4 h-4" /> Sound alert</label>
            </div>
            {error && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{error}</p>}
            <div className="grid sm:grid-cols-3 gap-3 text-sm">
              <label className="space-y-1">
                <span className="text-muted-foreground">EAR threshold (0.10–0.40)</span>
                <input type="number" min={0.1} max={0.4} step={0.01} value={earThreshold} onChange={(e) => setEarThreshold(Math.min(0.4, Math.max(0.1, Number(e.target.value) || 0.21)))} className={numberInput} />
              </label>
              <label className="space-y-1">
                <span className="text-muted-foreground">Eye-closure alert (seconds)</span>
                <input type="number" min={0.5} max={5} step={0.5} value={alertDurationSec} onChange={(e) => setAlertDurationSec(Math.min(5, Math.max(0.5, Number(e.target.value) || 1.5)))} className={numberInput} />
              </label>
              <label className="space-y-1">
                <span className="text-muted-foreground">MAR yawn threshold (0.40–1.00)</span>
                <input type="number" min={0.4} max={1} step={0.05} value={marThreshold} onChange={(e) => setMarThreshold(Math.min(1, Math.max(0.4, Number(e.target.value) || 0.6)))} className={numberInput} />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card text-card-foreground p-5 space-y-5">
            <h2 className="font-semibold flex items-center gap-2"><Eye className="w-5 h-5" /> Live analysis</h2>
            <div className={`rounded-xl p-4 ${isAlert ? "bg-red-500/15 border border-red-500/40" : "bg-muted"}`}>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Detection state</p>
              <p className={`text-2xl font-bold mt-1 ${isAlert ? "text-red-600 dark:text-red-300" : ""}`}>{statusText}</p>
              <p className="text-sm text-muted-foreground mt-2">{message}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-muted rounded-xl p-4"><p className="text-xs text-muted-foreground">Eye aspect ratio (EAR)</p><p className="text-2xl font-semibold mt-1">{ear === null ? "—" : ear.toFixed(3)}</p></div>
              <div className="bg-muted rounded-xl p-4"><p className="text-xs text-muted-foreground">Mouth aspect ratio (MAR)</p><p className="text-2xl font-semibold mt-1">{mar === null ? "—" : mar.toFixed(3)}</p></div>
              <div className="bg-muted rounded-xl p-4"><p className="text-xs text-muted-foreground">Eyes closed</p><p className="text-2xl font-semibold mt-1">{(closedDuration / 1000).toFixed(1)}s</p></div>
              <div className="bg-muted rounded-xl p-4"><p className="text-xs text-muted-foreground">Eye-blink confidence</p><p className="text-2xl font-semibold mt-1">{confidence === null ? "—" : `${Math.round(confidence * 100)}%`}</p></div>
              <div className="bg-muted rounded-xl p-4"><p className="text-xs text-muted-foreground">Processing rate</p><p className="text-2xl font-semibold mt-1">{isRunning ? `${fps} FPS` : "—"}</p></div>
              <div className="bg-muted rounded-xl p-4"><p className="text-xs text-muted-foreground">Session duration</p><p className="text-2xl font-semibold mt-1">{fmtDuration(elapsed)}</p></div>
            </div>
            <div className="text-xs text-muted-foreground space-y-1">
              <p>EAR threshold: {earThreshold.toFixed(2)} • Alert after {alertDurationSec.toFixed(1)}s of eye closure</p>
              <p>MAR threshold: {marThreshold.toFixed(2)} • Yawn after {(YAWN_ALERT_MS / 1000).toFixed(1)}s with mouth wide open</p>
              <p>Model: MediaPipe Face Landmarker (in-browser){confidence === null && isRunning ? "" : ""}</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card text-card-foreground p-5">
          <h2 className="font-semibold flex items-center gap-2"><History className="w-5 h-5" /> Session history</h2>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground mt-3">No sessions yet. Completed sessions appear here (server when the API/database is reachable, otherwise on this device).</p>
          ) : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {history.map((s) => (
                <li key={s.id} className="py-2 flex flex-wrap gap-x-4 gap-y-1 items-center justify-between">
                  <span>{new Date(s.startedAt).toLocaleString()} {s.endedAt === null && <span className="text-cyan-600 dark:text-cyan-300">(in progress)</span>}</span>
                  <span className="text-muted-foreground">Alerts: {s.alertCount} • Yawns: {s.yawnCount} • {s.source === "server" ? "Server" : "This device"}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
          <strong>Research prototype only.</strong> This heuristic is not a validated or safety-certified driver monitoring system. Lighting, glasses, camera angle and individual eye shape can affect results. Do not use it to decide whether it is safe to drive.
        </div>
      </div>
    </main>
  );
}
