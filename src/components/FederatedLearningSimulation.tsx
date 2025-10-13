"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { 
  Network, 
  Cpu, 
  Shield, 
  TrendingUp, 
  RefreshCw,
  CheckCircle2,
  Clock
} from "lucide-react";

interface EdgeDevice {
  id: string;
  name: string;
  location: string;
  status: "training" | "syncing" | "idle" | "ready";
  localAccuracy: number;
  samplesProcessed: number;
  trainingProgress: number;
}

export default function FederatedLearningSimulation() {
  const [devices, setDevices] = useState<EdgeDevice[]>([
    {
      id: "edge-01",
      name: "Vehicle Unit A",
      location: "San Francisco, CA",
      status: "training",
      localAccuracy: 94.5,
      samplesProcessed: 1250,
      trainingProgress: 65,
    },
    {
      id: "edge-02",
      name: "Vehicle Unit B",
      location: "New York, NY",
      status: "syncing",
      localAccuracy: 92.8,
      samplesProcessed: 980,
      trainingProgress: 85,
    },
    {
      id: "edge-03",
      name: "Vehicle Unit C",
      location: "Austin, TX",
      status: "training",
      localAccuracy: 95.2,
      samplesProcessed: 1420,
      trainingProgress: 45,
    },
    {
      id: "edge-04",
      name: "Vehicle Unit D",
      location: "Seattle, WA",
      status: "ready",
      localAccuracy: 93.7,
      samplesProcessed: 1100,
      trainingProgress: 100,
    },
  ]);

  const [globalModel, setGlobalModel] = useState({
    version: "v3.2.4",
    accuracy: 94.8,
    round: 156,
    devicesParticipating: 4,
  });

  const [isAggregating, setIsAggregating] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setDevices((prevDevices) =>
        prevDevices.map((device) => {
          if (device.status === "training" && device.trainingProgress < 100) {
            return {
              ...device,
              trainingProgress: Math.min(device.trainingProgress + Math.random() * 10, 100),
              samplesProcessed: device.samplesProcessed + Math.floor(Math.random() * 50),
              localAccuracy: Math.min(device.localAccuracy + Math.random() * 0.5, 98),
            };
          } else if (device.status === "training" && device.trainingProgress >= 100) {
            return { ...device, status: "ready", trainingProgress: 100 };
          } else if (device.status === "syncing") {
            return { ...device, status: "idle", trainingProgress: 0 };
          }
          return device;
        })
      );
    }, 1500);

    return () => clearInterval(interval);
  }, []);

  const handleAggregation = () => {
    setIsAggregating(true);
    
    // Set all devices to syncing
    setDevices((prevDevices) =>
      prevDevices.map((device) => ({ ...device, status: "syncing" }))
    );

    setTimeout(() => {
      // Update global model
      setGlobalModel((prev) => ({
        ...prev,
        version: `v3.2.${parseInt(prev.version.split('.')[2]) + 1}`,
        accuracy: Math.min(prev.accuracy + Math.random() * 0.5, 99),
        round: prev.round + 1,
      }));

      // Reset devices to training
      setDevices((prevDevices) =>
        prevDevices.map((device) => ({
          ...device,
          status: "training",
          trainingProgress: 0,
        }))
      );

      setIsAggregating(false);
    }, 3000);
  };

  const getStatusColor = (status: EdgeDevice["status"]) => {
    switch (status) {
      case "training":
        return "bg-blue-500";
      case "syncing":
        return "bg-purple-500";
      case "idle":
        return "bg-gray-500";
      case "ready":
        return "bg-green-500";
    }
  };

  const getStatusBadge = (status: EdgeDevice["status"]) => {
    switch (status) {
      case "training":
        return "secondary";
      case "syncing":
        return "default";
      case "idle":
        return "outline";
      case "ready":
        return "default";
    }
  };

  return (
    <Card className="p-6">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Network className="w-6 h-6 text-blue-500" />
              Federated Learning Network
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Distributed training across edge devices with privacy preservation
            </p>
          </div>
        </div>

        {/* Global Model Status */}
        <div className="bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-pink-500/10 rounded-lg p-4 border border-blue-500/20">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
              Global Model Status
            </span>
            <Badge variant="outline" className="text-xs">
              <Shield className="w-3 h-3 mr-1" />
              Privacy-Preserving
            </Badge>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {globalModel.version}
              </div>
              <div className="text-xs text-muted-foreground">Version</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {globalModel.accuracy.toFixed(1)}%
              </div>
              <div className="text-xs text-muted-foreground">Global Accuracy</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {globalModel.round}
              </div>
              <div className="text-xs text-muted-foreground">Training Round</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-pink-600 dark:text-pink-400">
                {globalModel.devicesParticipating}
              </div>
              <div className="text-xs text-muted-foreground">Active Devices</div>
            </div>
          </div>

          <div className="mt-4">
            <Button 
              onClick={handleAggregation}
              disabled={isAggregating || devices.some(d => d.status !== "ready")}
              className="w-full"
            >
              {isAggregating ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Aggregating Models...
                </>
              ) : (
                <>
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Aggregate & Update Global Model
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Edge Devices */}
        <div className="space-y-4">
          <h4 className="font-semibold flex items-center gap-2">
            <Cpu className="w-5 h-5" />
            Edge Devices Training Status
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {devices.map((device) => (
              <Card key={device.id} className="p-4 border-2">
                <div className="space-y-3">
                  {/* Device Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h5 className="font-semibold">{device.name}</h5>
                      <p className="text-xs text-muted-foreground">{device.location}</p>
                    </div>
                    <Badge variant={getStatusBadge(device.status)}>
                      <div className={`w-2 h-2 rounded-full ${getStatusColor(device.status)} mr-1.5 ${device.status === 'training' ? 'animate-pulse' : ''}`}></div>
                      {device.status}
                    </Badge>
                  </div>

                  {/* Training Progress */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Training Progress</span>
                      <span className="font-semibold">{Math.round(device.trainingProgress)}%</span>
                    </div>
                    <Progress value={device.trainingProgress} className="h-2" />
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t">
                    <div>
                      <div className="text-xs text-muted-foreground">Local Accuracy</div>
                      <div className="text-sm font-bold text-green-600 dark:text-green-400">
                        {device.localAccuracy.toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Samples</div>
                      <div className="text-sm font-bold">{device.samplesProcessed.toLocaleString()}</div>
                    </div>
                  </div>

                  {/* Status Icon */}
                  {device.status === "ready" && (
                    <div className="flex items-center gap-2 text-xs text-green-600 dark:text-green-400 pt-2 border-t">
                      <CheckCircle2 className="w-4 h-4" />
                      Ready for aggregation
                    </div>
                  )}
                  {device.status === "training" && (
                    <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 pt-2 border-t">
                      <Clock className="w-4 h-4" />
                      Training on local data
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="pt-4 border-t text-xs text-muted-foreground">
          <p>
            <Shield className="w-3 h-3 inline mr-1" />
            Federated Learning ensures data privacy by training models locally on each device. 
            Only model updates are shared, never raw data.
          </p>
        </div>
      </div>
    </Card>
  );
}