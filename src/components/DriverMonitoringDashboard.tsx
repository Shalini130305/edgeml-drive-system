"use client";

import { useState, useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Eye, 
  AlertTriangle, 
  Heart, 
  Activity, 
  Camera, 
  Wifi,
  Brain,
  ThermometerSun,
  Video,
  VideoOff
} from "lucide-react";

interface DriverState {
  emotion: "Alert" | "Drowsy" | "Sleeping" | "Stressed";
  confidence: number;
  eyesClosed: boolean;
  headPosition: string;
  attentionLevel: number;
}

export default function DriverMonitoringDashboard() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [driverState, setDriverState] = useState<DriverState>({
    emotion: "Alert",
    confidence: 98,
    eyesClosed: false,
    headPosition: "Forward",
    attentionLevel: 95,
  });

  const [alerts, setAlerts] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Start camera
  const startCamera = async () => {
    try {
      setCameraError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user"
        } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setIsCameraActive(true);
        setIsProcessing(true);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setCameraError("Unable to access camera. Please grant camera permissions.");
      setIsCameraActive(false);
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setIsProcessing(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (!isCameraActive) return;

    // Simulate real-time emotion detection updates when camera is active
    const interval = setInterval(() => {
      const emotions: ("Alert" | "Drowsy" | "Sleeping" | "Stressed")[] = [
        "Alert",
        "Alert",
        "Alert",
        "Drowsy",
        "Stressed",
      ];
      const randomEmotion = emotions[Math.floor(Math.random() * emotions.length)];
      const eyesClosed = randomEmotion === "Sleeping" || Math.random() > 0.9;
      const headPositions = ["Forward", "Left", "Right", "Down"];
      const headPosition =
        headPositions[Math.floor(Math.random() * headPositions.length)];

      const newState: DriverState = {
        emotion: randomEmotion,
        confidence: 85 + Math.floor(Math.random() * 15),
        eyesClosed,
        headPosition,
        attentionLevel: randomEmotion === "Alert" ? 90 + Math.floor(Math.random() * 10) : 40 + Math.floor(Math.random() * 40),
      };

      setDriverState(newState);

      // Generate alerts
      if (randomEmotion === "Drowsy" || randomEmotion === "Sleeping") {
        setAlerts((prev) => [
          `${new Date().toLocaleTimeString()}: Drowsiness detected - ${randomEmotion}`,
          ...prev.slice(0, 4),
        ]);
      } else if (eyesClosed) {
        setAlerts((prev) => [
          `${new Date().toLocaleTimeString()}: Eyes closed detected`,
          ...prev.slice(0, 4),
        ]);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [isCameraActive]);

  const getEmotionColor = (emotion: string) => {
    switch (emotion) {
      case "Alert":
        return "bg-green-500";
      case "Drowsy":
        return "bg-yellow-500";
      case "Sleeping":
        return "bg-red-500";
      case "Stressed":
        return "bg-orange-500";
      default:
        return "bg-gray-500";
    }
  };

  const getEmotionBadgeVariant = (emotion: string) => {
    switch (emotion) {
      case "Alert":
        return "default";
      case "Drowsy":
        return "secondary";
      case "Sleeping":
        return "destructive";
      case "Stressed":
        return "secondary";
      default:
        return "outline";
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Video Feed */}
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Camera className="w-5 h-5" />
                Live Camera Feed
              </h3>
              <div className="flex items-center gap-2">
                <Wifi className={`w-4 h-4 ${isCameraActive ? 'text-green-500' : 'text-gray-400'}`} />
                <span className="text-xs text-muted-foreground">
                  {isCameraActive ? "Connected" : "Disconnected"}
                </span>
              </div>
            </div>

            {/* Camera Feed */}
            <div className="relative bg-gradient-to-br from-slate-800 to-slate-900 rounded-lg overflow-hidden aspect-video">
              {/* Video Element */}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`absolute inset-0 w-full h-full object-cover ${!isCameraActive ? 'hidden' : ''}`}
              />

              {/* Placeholder when camera is off */}
              {!isCameraActive && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center space-y-4">
                    <VideoOff className="w-16 h-16 mx-auto text-muted-foreground" />
                    <p className="text-muted-foreground">Camera not active</p>
                    <Button onClick={startCamera} size="lg">
                      <Video className="w-4 h-4 mr-2" />
                      Start Camera
                    </Button>
                  </div>
                </div>
              )}

              {/* Face Detection Overlay (when camera is active) */}
              {isCameraActive && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="relative">
                    {/* Face Detection Box */}
                    <div className="w-48 h-64 border-2 border-blue-500 rounded-lg relative">
                      <div className="absolute top-0 left-0 w-3 h-3 border-t-4 border-l-4 border-blue-500"></div>
                      <div className="absolute top-0 right-0 w-3 h-3 border-t-4 border-r-4 border-blue-500"></div>
                      <div className="absolute bottom-0 left-0 w-3 h-3 border-b-4 border-l-4 border-blue-500"></div>
                      <div className="absolute bottom-0 right-0 w-3 h-3 border-b-4 border-r-4 border-blue-500"></div>
                      
                      {/* Eye tracking indicators */}
                      <div className="absolute top-16 left-8 flex gap-8">
                        <div className={`w-6 h-6 rounded-full ${driverState.eyesClosed ? 'bg-red-500' : 'bg-green-500'} animate-pulse`}></div>
                        <div className={`w-6 h-6 rounded-full ${driverState.eyesClosed ? 'bg-red-500' : 'bg-green-500'} animate-pulse`}></div>
                      </div>
                      
                      {/* Head position indicator */}
                      <div className="absolute top-2 right-2 bg-black/70 px-2 py-1 rounded text-xs text-white">
                        Head: {driverState.headPosition}
                      </div>
                    </div>
                    
                    {/* Emotion label */}
                    <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
                      <Badge variant={getEmotionBadgeVariant(driverState.emotion)} className="text-sm">
                        {driverState.emotion} ({driverState.confidence}%)
                      </Badge>
                    </div>
                  </div>
                </div>
              )}

              {/* Processing indicator */}
              {isProcessing && (
                <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/70 px-3 py-1.5 rounded-full">
                  <Brain className="w-4 h-4 text-purple-400 animate-pulse" />
                  <span className="text-xs text-white">Vision Transformer Active</span>
                </div>
              )}

              {/* FPS Counter */}
              {isCameraActive && (
                <div className="absolute top-4 right-4 bg-black/70 px-3 py-1.5 rounded text-xs text-white">
                  30 FPS
                </div>
              )}

              {/* Camera Controls */}
              {isCameraActive && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
                  <Button onClick={stopCamera} variant="destructive" size="sm">
                    <VideoOff className="w-4 h-4 mr-2" />
                    Stop Camera
                  </Button>
                </div>
              )}
            </div>

            {/* Error Message */}
            {cameraError && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{cameraError}</AlertDescription>
              </Alert>
            )}
          </div>
        </Card>

        {/* Emotion Detection Status */}
        <Card className="p-6">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Driver State Analysis
            </h3>

            <div className="space-y-4">
              {/* Current Emotion */}
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${getEmotionColor(driverState.emotion)} animate-pulse`}></div>
                  <div>
                    <p className="text-sm text-muted-foreground">Current State</p>
                    <p className="text-2xl font-bold">{driverState.emotion}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Confidence</p>
                  <p className="text-2xl font-bold">{driverState.confidence}%</p>
                </div>
              </div>

              {/* Attention Level */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Attention Level</span>
                  <span className="font-semibold">{driverState.attentionLevel}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      driverState.attentionLevel > 70 ? 'bg-green-500' : 
                      driverState.attentionLevel > 40 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${driverState.attentionLevel}%` }}
                  ></div>
                </div>
              </div>

              {/* Eye Status */}
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <span className="text-sm font-medium flex items-center gap-2">
                  <Eye className="w-4 h-4" />
                  Eye Status
                </span>
                <Badge variant={driverState.eyesClosed ? "destructive" : "default"}>
                  {driverState.eyesClosed ? "Closed" : "Open"}
                </Badge>
              </div>

              {/* Head Position */}
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <span className="text-sm font-medium flex items-center gap-2">
                  <ThermometerSun className="w-4 h-4" />
                  Head Position
                </span>
                <Badge variant="outline">{driverState.headPosition}</Badge>
              </div>

              {/* Model Info */}
              <div className="pt-4 border-t">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Brain className="w-4 h-4" />
                  <span>Vision Transformer Model v3.2 | Edge Computing</span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Alert System */}
      <Card className="p-6">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Alert System
          </h3>

          <div className="space-y-2">
            {alerts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Heart className="w-8 h-8 mx-auto mb-2 text-green-500" />
                <p>All systems normal - Driver is alert</p>
              </div>
            ) : (
              alerts.map((alert, index) => (
                <Alert key={index} variant={index === 0 ? "destructive" : "default"}>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{alert}</AlertDescription>
                </Alert>
              ))
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}