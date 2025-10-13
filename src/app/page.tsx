"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Brain, 
  Shield, 
  Zap, 
  Network,
  Activity,
  Eye,
  Cpu,
  ArrowRight,
  CheckCircle2
} from "lucide-react";
import DriverMonitoringDashboard from "@/components/DriverMonitoringDashboard";
import EmotionRecognitionDemo from "@/components/EmotionRecognitionDemo";
import FederatedLearningSimulation from "@/components/FederatedLearningSimulation";
import BiometricSensorVisualization from "@/components/BiometricSensorVisualization";

export default function Home() {
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 md:py-24">
        <div className="text-center space-y-6 max-w-4xl mx-auto">
          <Badge variant="outline" className="text-sm px-4 py-1">
            <Zap className="w-3 h-3 mr-2" />
            AI-Powered Driver Safety System
          </Badge>
          
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
            EdgeML-Drive X
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground">
            A Self-Learning Predictive Driver Awareness and Emotion Detection System
          </p>
          
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Using Vision Transformers and Federated Edge AI to revolutionize driver safety 
            through real-time emotion detection, biometric monitoring, and distributed learning.
          </p>

          <div className="flex flex-wrap gap-4 justify-center pt-4">
            <Button size="lg" onClick={() => setActiveTab("demo")}>
              <Eye className="w-4 h-4 mr-2" />
              Live Demo
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => setActiveTab("technology")}>
              <Brain className="w-4 h-4 mr-2" />
              Technology Stack
            </Button>
          </div>
        </div>

        {/* Key Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-16">
          <Card className="p-6 text-center hover:shadow-lg transition-shadow">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-purple-500/10 mb-4">
              <Brain className="w-6 h-6 text-purple-500" />
            </div>
            <h3 className="font-semibold mb-2">Vision Transformers</h3>
            <p className="text-sm text-muted-foreground">
              Advanced ViT architecture for accurate emotion classification
            </p>
          </Card>

          <Card className="p-6 text-center hover:shadow-lg transition-shadow">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-500/10 mb-4">
              <Network className="w-6 h-6 text-blue-500" />
            </div>
            <h3 className="font-semibold mb-2">Federated Learning</h3>
            <p className="text-sm text-muted-foreground">
              Privacy-preserving distributed training across edge devices
            </p>
          </Card>

          <Card className="p-6 text-center hover:shadow-lg transition-shadow">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-500/10 mb-4">
              <Activity className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="font-semibold mb-2">Biometric Sensors</h3>
            <p className="text-sm text-muted-foreground">
              Real-time monitoring of heart rate, GSR, and temperature
            </p>
          </Card>

          <Card className="p-6 text-center hover:shadow-lg transition-shadow">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-500/10 mb-4">
              <Shield className="w-6 h-6 text-green-500" />
            </div>
            <h3 className="font-semibold mb-2">Edge Computing</h3>
            <p className="text-sm text-muted-foreground">
              Low-latency processing with 12ms inference time
            </p>
          </Card>
        </div>
      </section>

      {/* Main Content Tabs */}
      <section className="container mx-auto px-4 pb-16">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <TabsList className="grid w-full max-w-2xl mx-auto grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="demo">Live Demo</TabsTrigger>
            <TabsTrigger value="technology">Technology</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-8">
            <div className="max-w-4xl mx-auto space-y-8">
              <Card className="p-8">
                <h2 className="text-3xl font-bold mb-6">System Overview</h2>
                
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-semibold mb-3">Problem Statement</h3>
                    <p className="text-muted-foreground">
                      Driver drowsiness and distraction are leading causes of road accidents worldwide. 
                      Traditional systems lack real-time emotion detection and adaptive learning capabilities.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-xl font-semibold mb-3">Our Solution</h3>
                    <p className="text-muted-foreground mb-4">
                      EdgeML-Drive X combines cutting-edge AI technologies to create an intelligent, 
                      self-learning driver monitoring system that operates at the edge with minimal latency.
                    </p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex gap-3">
                        <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium">Real-time Emotion Detection</p>
                          <p className="text-sm text-muted-foreground">
                            4-class classification: Alert, Drowsy, Sleeping, Stressed
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex gap-3">
                        <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium">Biometric Integration</p>
                          <p className="text-sm text-muted-foreground">
                            Heart rate, GSR, and temperature monitoring
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex gap-3">
                        <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium">Privacy-Preserving</p>
                          <p className="text-sm text-muted-foreground">
                            Federated learning keeps data on device
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex gap-3">
                        <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium">Edge Processing</p>
                          <p className="text-sm text-muted-foreground">
                            12ms inference time, no cloud dependency
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="p-6">
                  <div className="text-4xl font-bold text-green-600 mb-2">94.8%</div>
                  <p className="text-sm text-muted-foreground">Global Model Accuracy</p>
                </Card>
                
                <Card className="p-6">
                  <div className="text-4xl font-bold text-blue-600 mb-2">12ms</div>
                  <p className="text-sm text-muted-foreground">Average Inference Time</p>
                </Card>
                
                <Card className="p-6">
                  <div className="text-4xl font-bold text-purple-600 mb-2">86M</div>
                  <p className="text-sm text-muted-foreground">Model Parameters</p>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Demo Tab */}
          <TabsContent value="demo" className="space-y-8">
            <div className="space-y-8">
              <div>
                <h2 className="text-3xl font-bold mb-2">Live System Demo</h2>
                <p className="text-muted-foreground">
                  Experience the EdgeML-Drive X system in action with real-time simulations
                </p>
              </div>

              {/* Driver Monitoring */}
              <div>
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Eye className="w-5 h-5" />
                  Driver Monitoring Dashboard
                </h3>
                <DriverMonitoringDashboard />
              </div>

              {/* Emotion Recognition */}
              <div>
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Brain className="w-5 h-5" />
                  Vision Transformer Analysis
                </h3>
                <EmotionRecognitionDemo />
              </div>

              {/* Biometric Sensors */}
              <div>
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Biometric Sensor Data
                </h3>
                <BiometricSensorVisualization />
              </div>

              {/* Federated Learning */}
              <div>
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Network className="w-5 h-5" />
                  Federated Learning Network
                </h3>
                <FederatedLearningSimulation />
              </div>
            </div>
          </TabsContent>

          {/* Technology Tab */}
          <TabsContent value="technology" className="space-y-8">
            <div className="max-w-4xl mx-auto space-y-8">
              <div>
                <h2 className="text-3xl font-bold mb-2">Technology Stack</h2>
                <p className="text-muted-foreground">
                  Advanced AI and edge computing technologies powering the system
                </p>
              </div>

              <Card className="p-8">
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Brain className="w-5 h-5 text-purple-500" />
                  Vision Transformer (ViT) Architecture
                </h3>
                
                <div className="space-y-4">
                  <p className="text-muted-foreground">
                    Our emotion detection system uses a custom Vision Transformer model optimized for edge deployment.
                  </p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-muted rounded-lg">
                      <div className="text-2xl font-bold">12</div>
                      <div className="text-xs text-muted-foreground">Transformer Layers</div>
                    </div>
                    <div className="text-center p-4 bg-muted rounded-lg">
                      <div className="text-2xl font-bold">8</div>
                      <div className="text-xs text-muted-foreground">Attention Heads</div>
                    </div>
                    <div className="text-center p-4 bg-muted rounded-lg">
                      <div className="text-2xl font-bold">86M</div>
                      <div className="text-xs text-muted-foreground">Parameters</div>
                    </div>
                    <div className="text-center p-4 bg-muted rounded-lg">
                      <div className="text-2xl font-bold">224×224</div>
                      <div className="text-xs text-muted-foreground">Input Resolution</div>
                    </div>
                  </div>

                  <div className="bg-muted/50 p-4 rounded-lg">
                    <p className="text-sm font-mono">
                      Input → Patch Embedding → Positional Encoding → 
                      12× Transformer Encoder → Classification Head → Softmax
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-8">
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Network className="w-5 h-5 text-blue-500" />
                  Federated Learning Framework
                </h3>
                
                <div className="space-y-4">
                  <p className="text-muted-foreground">
                    Privacy-preserving distributed training ensures data never leaves the vehicle while 
                    continuously improving the global model.
                  </p>
                  
                  <div className="space-y-2">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-bold text-blue-600">1</span>
                      </div>
                      <div>
                        <p className="font-medium">Local Training</p>
                        <p className="text-sm text-muted-foreground">
                          Each vehicle trains on local data without sharing raw information
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-bold text-blue-600">2</span>
                      </div>
                      <div>
                        <p className="font-medium">Model Updates</p>
                        <p className="text-sm text-muted-foreground">
                          Only encrypted model weights are shared with central aggregator
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-bold text-blue-600">3</span>
                      </div>
                      <div>
                        <p className="font-medium">Global Aggregation</p>
                        <p className="text-sm text-muted-foreground">
                          Server combines updates to improve the global model
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-bold text-blue-600">4</span>
                      </div>
                      <div>
                        <p className="font-medium">Model Distribution</p>
                        <p className="text-sm text-muted-foreground">
                          Updated global model is distributed back to all devices
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-8">
                <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-green-500" />
                  Edge Computing Infrastructure
                </h3>
                
                <div className="space-y-4">
                  <p className="text-muted-foreground">
                    Optimized for low-power edge devices with hardware acceleration support.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-muted p-4 rounded-lg">
                      <h4 className="font-semibold mb-2">Hardware Support</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• NVIDIA Jetson (GPU acceleration)</li>
                        <li>• ARM Cortex-A processors</li>
                        <li>• Intel Neural Compute Stick</li>
                        <li>• Google Coral Edge TPU</li>
                      </ul>
                    </div>
                    
                    <div className="bg-muted p-4 rounded-lg">
                      <h4 className="font-semibold mb-2">Optimizations</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• INT8 quantization</li>
                        <li>• Model pruning (30% reduction)</li>
                        <li>• TensorRT optimization</li>
                        <li>• Dynamic batching</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>EdgeML-Drive X • Self-Learning Driver Awareness System • Powered by Vision Transformers & Federated Edge AI</p>
        </div>
      </footer>
    </div>
  );
}