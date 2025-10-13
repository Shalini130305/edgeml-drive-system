"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Heart, 
  Activity, 
  ThermometerSun,
  TrendingUp,
  TrendingDown,
  Minus
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";

interface BiometricData {
  timestamp: string;
  heartRate: number;
  gsr: number;
  temperature: number;
}

export default function BiometricSensorVisualization() {
  const [biometricData, setBiometricData] = useState<BiometricData[]>([
    { timestamp: "0s", heartRate: 72, gsr: 4.2, temperature: 36.8 },
    { timestamp: "5s", heartRate: 74, gsr: 4.5, temperature: 36.9 },
    { timestamp: "10s", heartRate: 73, gsr: 4.3, temperature: 36.8 },
    { timestamp: "15s", heartRate: 75, gsr: 4.7, temperature: 37.0 },
    { timestamp: "20s", heartRate: 76, gsr: 5.1, temperature: 37.1 },
  ]);

  const [currentReadings, setCurrentReadings] = useState({
    heartRate: 72,
    gsr: 4.2,
    temperature: 36.8,
  });

  const [trends, setTrends] = useState({
    heartRate: "stable",
    gsr: "up",
    temperature: "stable",
  });

  useEffect(() => {
    const interval = setInterval(() => {
      // Generate realistic biometric data
      const newHeartRate = 70 + Math.floor(Math.random() * 15);
      const newGsr = 3 + Math.random() * 4;
      const newTemperature = 36.5 + Math.random() * 1;

      const newDataPoint: BiometricData = {
        timestamp: new Date().toLocaleTimeString(),
        heartRate: newHeartRate,
        gsr: parseFloat(newGsr.toFixed(1)),
        temperature: parseFloat(newTemperature.toFixed(1)),
      };

      setBiometricData((prev) => {
        const updated = [...prev.slice(-19), newDataPoint];
        return updated;
      });

      // Update current readings
      setCurrentReadings({
        heartRate: newHeartRate,
        gsr: parseFloat(newGsr.toFixed(1)),
        temperature: parseFloat(newTemperature.toFixed(1)),
      });

      // Calculate trends
      setBiometricData((prev) => {
        if (prev.length >= 2) {
          const lastTwo = prev.slice(-2);
          setTrends({
            heartRate: lastTwo[1].heartRate > lastTwo[0].heartRate + 2 ? "up" : lastTwo[1].heartRate < lastTwo[0].heartRate - 2 ? "down" : "stable",
            gsr: lastTwo[1].gsr > lastTwo[0].gsr + 0.5 ? "up" : lastTwo[1].gsr < lastTwo[0].gsr - 0.5 ? "down" : "stable",
            temperature: lastTwo[1].temperature > lastTwo[0].temperature + 0.2 ? "up" : lastTwo[1].temperature < lastTwo[0].temperature - 0.2 ? "down" : "stable",
          });
        }
        return prev;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "up":
        return <TrendingUp className="w-4 h-4 text-orange-500" />;
      case "down":
        return <TrendingDown className="w-4 h-4 text-blue-500" />;
      default:
        return <Minus className="w-4 h-4 text-gray-500" />;
    }
  };

  const getHeartRateStatus = (hr: number) => {
    if (hr < 60) return { status: "Low", color: "text-blue-600" };
    if (hr > 100) return { status: "Elevated", color: "text-red-600" };
    return { status: "Normal", color: "text-green-600" };
  };

  const getGsrStatus = (gsr: number) => {
    if (gsr > 6) return { status: "High Stress", color: "text-red-600" };
    if (gsr > 4) return { status: "Moderate", color: "text-yellow-600" };
    return { status: "Relaxed", color: "text-green-600" };
  };

  const getTempStatus = (temp: number) => {
    if (temp < 36.5) return { status: "Low", color: "text-blue-600" };
    if (temp > 37.5) return { status: "Elevated", color: "text-red-600" };
    return { status: "Normal", color: "text-green-600" };
  };

  return (
    <div className="space-y-6">
      {/* Current Readings Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Heart Rate */}
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5 text-red-500" />
                <span className="font-semibold">Heart Rate</span>
              </div>
              {getTrendIcon(trends.heartRate)}
            </div>
            
            <div>
              <div className="text-4xl font-bold">{currentReadings.heartRate}</div>
              <div className="text-sm text-muted-foreground">BPM</div>
            </div>

            <Badge variant="outline" className={getHeartRateStatus(currentReadings.heartRate).color}>
              {getHeartRateStatus(currentReadings.heartRate).status}
            </Badge>
          </div>
        </Card>

        {/* GSR */}
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-purple-500" />
                <span className="font-semibold">GSR (Stress)</span>
              </div>
              {getTrendIcon(trends.gsr)}
            </div>
            
            <div>
              <div className="text-4xl font-bold">{currentReadings.gsr}</div>
              <div className="text-sm text-muted-foreground">μS</div>
            </div>

            <Badge variant="outline" className={getGsrStatus(currentReadings.gsr).color}>
              {getGsrStatus(currentReadings.gsr).status}
            </Badge>
          </div>
        </Card>

        {/* Temperature */}
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ThermometerSun className="w-5 h-5 text-orange-500" />
                <span className="font-semibold">Temperature</span>
              </div>
              {getTrendIcon(trends.temperature)}
            </div>
            
            <div>
              <div className="text-4xl font-bold">{currentReadings.temperature}</div>
              <div className="text-sm text-muted-foreground">°C</div>
            </div>

            <Badge variant="outline" className={getTempStatus(currentReadings.temperature).color}>
              {getTempStatus(currentReadings.temperature).status}
            </Badge>
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Heart Rate Chart */}
        <Card className="p-6">
          <div className="space-y-4">
            <h4 className="font-semibold flex items-center gap-2">
              <Heart className="w-4 h-4 text-red-500" />
              Heart Rate Trend
            </h4>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={biometricData}>
                <defs>
                  <linearGradient id="colorHeartRate" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                <XAxis 
                  dataKey="timestamp" 
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis 
                  domain={[60, 90]}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip />
                <Area 
                  type="monotone" 
                  dataKey="heartRate" 
                  stroke="#ef4444" 
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorHeartRate)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* GSR Chart */}
        <Card className="p-6">
          <div className="space-y-4">
            <h4 className="font-semibold flex items-center gap-2">
              <Activity className="w-4 h-4 text-purple-500" />
              Galvanic Skin Response
            </h4>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={biometricData}>
                <defs>
                  <linearGradient id="colorGsr" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                <XAxis 
                  dataKey="timestamp" 
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis 
                  domain={[0, 10]}
                  tick={{ fontSize: 12 }}
                />
                <Tooltip />
                <Area 
                  type="monotone" 
                  dataKey="gsr" 
                  stroke="#a855f7" 
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorGsr)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Temperature Chart - Full Width */}
      <Card className="p-6">
        <div className="space-y-4">
          <h4 className="font-semibold flex items-center gap-2">
            <ThermometerSun className="w-4 h-4 text-orange-500" />
            Body Temperature Monitoring
          </h4>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={biometricData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
              <XAxis 
                dataKey="timestamp" 
                tick={{ fontSize: 12 }}
                interval="preserveStartEnd"
              />
              <YAxis 
                domain={[36, 38]}
                tick={{ fontSize: 12 }}
              />
              <Tooltip />
              <Line 
                type="monotone" 
                dataKey="temperature" 
                stroke="#f97316" 
                strokeWidth={2}
                dot={{ fill: "#f97316", r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}