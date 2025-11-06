import React, { useState, useEffect, useCallback, useRef } from 'react';
import CameraFeed from './components/CameraFeed';
import ControlPanel from './components/ControlPanel';
import LogPanel from './components/LogPanel';
import { AIModel, RobotStatus, LogEntry, LogType, Detection, ModelType, ClassificationResult } from './types';
import { inspectPartWithGemini } from './services/geminiService';

const App: React.FC = () => {
  const [models, setModels] = useState<AIModel[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [robotStatus, setRobotStatus] = useState<RobotStatus>(RobotStatus.DISCONNECTED);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [classifications, setClassifications] = useState<ClassificationResult[]>([]);
  
  const [geminiAnalysis, setGeminiAnalysis] = useState<string>('');
  const [isInspecting, setIsInspecting] = useState<boolean>(false);
  const [captureTrigger, setCaptureTrigger] = useState<boolean>(false);
  const [isSuctionOn, setIsSuctionOn] = useState<boolean>(false);

  const [cameraDevices, setCameraDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  
  const logCounter = useRef<number>(0);
  const inferenceInterval = useRef<number | null>(null);

  const addLog = useCallback((type: LogType, message: string) => {
    setLogs(prevLogs => {
        if (prevLogs.length > 100) {
            prevLogs = prevLogs.slice(prevLogs.length - 50);
        }
        return [
            ...prevLogs,
            {
                id: logCounter.current++,
                timestamp: new Date().toLocaleTimeString(),
                type,
                message
            }
        ]
    });
  }, []);

  useEffect(() => {
    addLog(LogType.SYSTEM, 'Application initialized. Ready for operations.');

    const getCameraDevices = async () => {
        try {
            await navigator.mediaDevices.getUserMedia({ video: true }); // Request permission
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = devices.filter(device => device.kind === 'videoinput');
            setCameraDevices(videoDevices);
            if (videoDevices.length > 0) {
                setSelectedCameraId(videoDevices[0].deviceId);
                addLog(LogType.SYSTEM, `Found ${videoDevices.length} camera(s). Defaulting to "${videoDevices[0].label}".`);
            } else {
                addLog(LogType.WARN, 'No camera devices found.');
            }
        } catch (error) {
            addLog(LogType.ERROR, 'Could not access camera. Please grant permission and refresh.');
        }
    };
    getCameraDevices();
  }, [addLog]);

  const handleModelUpload = (file: File) => {
    const isClassification = file.name.endsWith('.json');
    const isDetection = file.name.endsWith('.h5');

    if (!isClassification && !isDetection) {
      addLog(LogType.ERROR, 'Invalid file type. Only .h5 (detection) or .json (classification) models are supported.');
      return;
    }

    const newModel: AIModel = {
      id: `model-${Date.now()}`,
      name: file.name,
      file,
      type: isClassification ? ModelType.CLASSIFICATION : ModelType.DETECTION,
    };
    setModels(prev => [...prev, newModel]);
    if (!selectedModelId) {
      setSelectedModelId(newModel.id);
    }
    addLog(LogType.SUCCESS, `Model "${file.name}" (${newModel.type}) uploaded successfully.`);
  };

  const handleConnectRobot = () => {
    setRobotStatus(RobotStatus.CONNECTING);
    addLog(LogType.ROBOT, 'Connecting to Dobot Magician...');
    setTimeout(() => {
      setRobotStatus(RobotStatus.CONNECTED);
      addLog(LogType.SUCCESS, 'Successfully connected to Dobot Magician via simulated TCP/IP.');
    }, 2000);
  };
  
  const runRealtimeInference = useCallback(() => {
      const model = models.find(m => m.id === selectedModelId);
      if (!model) {
          setDetections([]);
          setClassifications([]);
          return;
      }

      if (model.type === ModelType.CLASSIFICATION) {
          const newClassifications: ClassificationResult[] = [
              { label: 'เป้', score: Math.random() * 0.06 + 0.94 }, // 94% - 100%
              { label: 'ไม่มีคน', score: Math.random() * 0.1 },
          ].sort((a,b) => b.score - a.score);
          setClassifications(newClassifications);
      } else { // ModelType.DETECTION
          const partTypes = ['car', 'person', 'truck', 'bicycle', 'traffic light'];
          const numDetections = 5 + Math.floor(Math.random() * 8); // 5 to 12 detections

          const newDetections = Array.from({ length: numDetections }, (_, i) => {
             const label = partTypes[Math.floor(Math.random() * partTypes.length)];
             return {
                id: `det-${Date.now()}-${i}`,
                label,
                score: 0.65 + Math.random() * 0.34, // score between 65% and 99%
                box: [
                    Math.random() * 700, // x position
                    Math.random() * 450, // y position
                    80 + Math.random() * 200, // width
                    80 + Math.random() * 200  // height
                ]
             } as Detection;
          });
          setDetections(newDetections);
      }
  }, [selectedModelId, models]);

  useEffect(() => {
    if (inferenceInterval.current) {
        clearInterval(inferenceInterval.current);
    }

    if (selectedModelId) {
        const modelName = models.find(m => m.id === selectedModelId)?.name || 'Unknown';
        addLog(LogType.AI, `Real-time AI inference started with model: ${modelName}.`);
        inferenceInterval.current = window.setInterval(runRealtimeInference, 500);
    } else {
        setDetections([]);
        setClassifications([]);
    }

    return () => {
        if (inferenceInterval.current) {
            clearInterval(inferenceInterval.current);
        }
    }
  }, [selectedModelId, models, addLog, runRealtimeInference]);


  const handleStartInspection = () => {
    if (robotStatus !== RobotStatus.CONNECTED) {
        addLog(LogType.WARN, 'Robot not connected. Cannot start sequence.');
        return;
    }
     if (!selectedModelId) {
        addLog(LogType.WARN, 'No AI model selected. Cannot start inspection.');
        return;
    }
    setRobotStatus(RobotStatus.RUNNING);
    addLog(LogType.SYSTEM, 'Automated robot sequence started. Acting on live AI results.');
  };

  const handleStopInspection = () => {
    setRobotStatus(RobotStatus.CONNECTED);
    addLog(LogType.SYSTEM, 'Automated robot sequence stopped. AI inference continues.');
  };

  const handleInspectPart = () => {
    addLog(LogType.AI, 'Triggering manual part inspection with Gemini.');
    setIsInspecting(true);
    setCaptureTrigger(true);
  };

  const handleFrameCaptured = useCallback(async (imageDataB64: string) => {
    setCaptureTrigger(false); 
    addLog(LogType.AI, 'Image captured, sending to Gemini for analysis...');
    const analysis = await inspectPartWithGemini(imageDataB64);
    setGeminiAnalysis(analysis);
    addLog(LogType.SUCCESS, 'Received analysis from Gemini.');
    setIsInspecting(false);
  }, [addLog]);

  const handleRobotCommand = (command: string, successMessage: string, duration = 1500) => {
    if (robotStatus !== RobotStatus.CONNECTED && robotStatus !== RobotStatus.RUNNING) {
      addLog(LogType.WARN, 'Cannot send command: Robot is disconnected.');
      return;
    }
    addLog(LogType.ROBOT, `Command: ${command}`);
    setTimeout(() => {
      addLog(LogType.ROBOT, `Action complete: ${successMessage}`);
    }, duration);
  };

  const handleRobotHome = () => handleRobotCommand('Homing robot arm...', 'Robot at home position.');
  const handleRobotPick = () => handleRobotCommand('Executing pick sequence...', 'Item picked from conveyor.');
  const handleRobotPlace = () => handleRobotCommand('Executing place sequence...', 'Item placed in PASS bin.');
  const handleRobotTestSuction = () => {
     if (robotStatus !== RobotStatus.CONNECTED && robotStatus !== RobotStatus.RUNNING) {
      addLog(LogType.WARN, 'Cannot send command: Robot is disconnected.');
      return;
    }
    const newSuctionState = !isSuctionOn;
    setIsSuctionOn(newSuctionState);
    addLog(LogType.ROBOT, `Command: Suction pump turned ${newSuctionState ? 'ON' : 'OFF'}.`);
  };
  
  const selectedModel = models.find(m => m.id === selectedModelId);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 lg:p-6 flex flex-col">
      <header className="mb-4">
        <h1 className="text-3xl lg:text-4xl font-bold text-center text-slate-100">AI Vision Quality Control Dashboard</h1>
        <p className="text-center text-slate-400">Dobot Magician Interface</p>
      </header>
      <main className="flex-grow grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 h-[calc(100vh-120px)]">
        <div className="lg:col-span-2 h-full min-h-[400px]">
          <CameraFeed 
            detections={detections} 
            classifications={classifications}
            modelType={selectedModel?.type ?? null}
            onFrameCapture={handleFrameCaptured}
            captureTrigger={captureTrigger}
            selectedCameraId={selectedCameraId}
          />
        </div>
        <div className="h-full min-h-[600px] lg:min-h-0">
          <ControlPanel
            models={models}
            onModelUpload={handleModelUpload}
            selectedModelId={selectedModelId}
            onSelectModel={setSelectedModelId}
            robotStatus={robotStatus}
            onConnectRobot={handleConnectRobot}
            onStartInspection={handleStartInspection}
            onStopInspection={handleStopInspection}
            onInspectPart={handleInspectPart}
            geminiAnalysis={geminiAnalysis}
            isInspecting={isInspecting}
            onRobotHome={handleRobotHome}
            onRobotPick={handleRobotPick}
            onRobotPlace={handleRobotPlace}
            onRobotTestSuction={handleRobotTestSuction}
            isSuctionOn={isSuctionOn}
            cameraDevices={cameraDevices}
            selectedCameraId={selectedCameraId}
            onSelectCamera={setSelectedCameraId}
          />
        </div>
        <div className="lg:col-span-3 h-full max-h-[250px] lg:max-h-[300px] min-h-[200px]">
            <LogPanel logs={logs} />
        </div>
      </main>
    </div>
  );
};

export default App;