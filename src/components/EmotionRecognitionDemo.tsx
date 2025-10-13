"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Brain, Zap, Layers, Play, Pause } from "lucide-react";

interface EmotionPrediction {
  emotion: "Alert" | "Drowsy" | "Sleeping" | "Stressed";
  probability: number;
  color: string;
}

export default function EmotionRecognitionDemo() {
  const [isProcessing, setIsProcessing] = useState(true);
  const [predictions, setPredictions] = useState<EmotionPrediction[]>([
    { emotion: "Alert", probability: 85, color: "bg-green-500" },
    { emotion: "Stressed", probability: 10, color: "bg-orange-500" },
    { emotion: "Drowsy", probability: 4, color: "bg-yellow-500" },
    { emotion: "Sleeping", probability: 1, color: "bg-red-500" },
  ]);
  
  const [processingStats, setProcessingStats] = useState({
    inferenceTime: 12,
    modelSize: 89,
    layers: 12,
    attentionHeads: 8,
    parameters: "86M",
  });

  useEffect(() => {
    if (!isProcessing) return;

    const interval = setInterval(() => {
      // Simulate varying predictions
      const emotionStates = [
        [85, 10, 4, 1],  // Alert dominant
        [92, 5, 2, 1],   // Very alert
        [45, 15, 35, 5], // Getting drowsy
        [30, 20, 45, 5], // Drowsy
        [88, 8, 3, 1],   // Alert again
      ];

      const randomState = emotionStates[Math.floor(Math.random() * emotionStates.length)];
      
      setPredictions([
        { emotion: "Alert", probability: randomState[0], color: "bg-green-500" },
        { emotion: "Stressed", probability: randomState[1], color: "bg-orange-500" },
        { emotion: "Drowsy", probability: randomState[2], color: "bg-yellow-500" },
        { emotion: "Sleeping", probability: randomState[3], color: "bg-red-500" },
      ]);

      setProcessingStats(prev => ({
        ...prev,
        inferenceTime: 10 + Math.floor(Math.random() * 8),
      }));
    }, 2500);

    return () => clearInterval(interval);
  }, [isProcessing]);

  const toggleProcessing = () => {
    setIsProcessing(!isProcessing);
  };

  return (
    <Card className="p-6">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Brain className="w-6 h-6 text-purple-500" />
              Vision Transformer Emotion Recognition
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Real-time classification using ViT architecture
            </p>
          </div>
          <Button 
            onClick={toggleProcessing}
            variant={isProcessing ? "destructive" : "default"}
            size="sm"
          >
            {isProcessing ? (
              <>
                <Pause className="w-4 h-4 mr-2" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Start
              </>
            )}
          </Button>
        </div>

        {/* Model Architecture Visualization */}
        <div className="bg-gradient-to-r from-purple-500/10 via-blue-500/10 to-cyan-500/10 rounded-lg p-4 border border-purple-500/20">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-purple-700 dark:text-purple-300">
              Model Architecture
            </span>
            <Badge variant="outline" className="text-xs">
              <Layers className="w-3 h-3 mr-1" />
              Transformer-based
            </Badge>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {processingStats.layers}
              </div>
              <div className="text-xs text-muted-foreground">Layers</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {processingStats.attentionHeads}
              </div>
              <div className="text-xs text-muted-foreground">Attention Heads</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">
                {processingStats.parameters}
              </div>
              <div className="text-xs text-muted-foreground">Parameters</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {processingStats.inferenceTime}ms
              </div>
              <div className="text-xs text-muted-foreground">Inference Time</div>
            </div>
          </div>
        </div>

        {/* Predictions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">Emotion Classification Results</h4>
            {isProcessing && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Zap className="w-4 h-4 text-yellow-500 animate-pulse" />
                Processing...
              </div>
            )}
          </div>

          <div className="space-y-3">
            {predictions.map((pred, index) => (
              <div key={pred.emotion} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${pred.color} ${index === 0 ? 'animate-pulse' : ''}`}></div>
                    <span className="font-medium">{pred.emotion}</span>
                    {index === 0 && (
                      <Badge variant="default" className="text-xs">Primary</Badge>
                    )}
                  </div>
                  <span className="font-semibold">{pred.probability}%</span>
                </div>
                <Progress 
                  value={pred.probability} 
                  className="h-2"
                  style={{
                    ['--progress-background' as any]: pred.color.replace('bg-', ''),
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Feature Extraction Info */}
        <div className="pt-4 border-t">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-muted-foreground">
            <div>
              <span className="font-semibold">Input:</span> 224×224 RGB
            </div>
            <div>
              <span className="font-semibold">Patches:</span> 16×16 tokens
            </div>
            <div>
              <span className="font-semibold">Output:</span> 4-class softmax
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}