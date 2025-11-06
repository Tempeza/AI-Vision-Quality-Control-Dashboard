import React, { useState, useRef } from 'react';
import { AIModel, RobotStatus } from '../types';
import { AiChipIcon, RobotIcon, UploadIcon, PlayIcon, StopIcon, PowerIcon, SparklesIcon, CameraIcon, HomeIcon, ArrowDownTrayIcon, ArrowUpTrayIcon, BeakerIcon } from './icons';

interface ControlPanelProps {
  models: AIModel[];
  onModelUpload: (file: File) => void;
  selectedModelId: string | null;
  onSelectModel: (id: string) => void;
  robotStatus: RobotStatus;
  onConnectRobot: () => void;
  onStartInspection: () => void;
  onStopInspection: () => void;
  onInspectPart: () => void;
  geminiAnalysis: string;
  isInspecting: boolean;
  onRobotHome: () => void;
  onRobotPick: () => void;
  onRobotPlace: () => void;
  onRobotTestSuction: () => void;
  isSuctionOn: boolean;
  cameraDevices: MediaDeviceInfo[];
  selectedCameraId: string;
  onSelectCamera: (deviceId: string) => void;
}

const StatusIndicator: React.FC<{ status: RobotStatus }> = ({ status }) => {
    const baseClasses = "w-4 h-4 rounded-full mr-2";
    let colorClass = "bg-slate-500";
    let text = "Unknown";
    let animate = false;

    switch (status) {
        case RobotStatus.DISCONNECTED: colorClass = "bg-red-500"; text = "Disconnected"; break;
        case RobotStatus.CONNECTING: colorClass = "bg-yellow-500"; text = "Connecting..."; animate = true; break;
        case RobotStatus.CONNECTED: colorClass = "bg-green-500"; text = "Connected"; break;
        case RobotStatus.RUNNING: colorClass = "bg-blue-500"; text = "Running"; animate = true; break;
        case RobotStatus.ERROR: colorClass = "bg-red-700"; text = "Error"; break;
    }

    return (
        <div className="flex items-center">
            <div className={`${baseClasses} ${colorClass} ${animate ? 'animate-pulse' : ''}`}></div>
            <span className="text-slate-300">{text}</span>
        </div>
    );
}

const ControlPanel: React.FC<ControlPanelProps> = (props) => {
  const { 
      models, onModelUpload, selectedModelId, onSelectModel,
      robotStatus, onConnectRobot, onStartInspection, onStopInspection,
      onInspectPart, geminiAnalysis, isInspecting,
      onRobotHome, onRobotPick, onRobotPlace, onRobotTestSuction, isSuctionOn,
      cameraDevices, selectedCameraId, onSelectCamera
  } = props;
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      onModelUpload(event.target.files[0]);
    }
  };

  const isRobotConnected = robotStatus === RobotStatus.CONNECTED || robotStatus === RobotStatus.RUNNING;
  const isRobotRunning = robotStatus === RobotStatus.RUNNING;

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg shadow-lg h-full flex flex-col p-4 space-y-6 overflow-y-auto">
      
      {/* Camera Settings Section */}
      <div className="space-y-3">
        <h3 className="flex items-center text-xl font-bold text-white"><CameraIcon className="w-6 h-6 mr-2" />Camera Settings</h3>
        <div className="bg-slate-700/50 p-3 rounded-lg">
          <label htmlFor="camera-select" className="block text-sm font-medium text-slate-300 mb-2">Camera Source:</label>
          <select 
            id="camera-select"
            value={selectedCameraId || ''}
            onChange={(e) => onSelectCamera(e.target.value)}
            disabled={cameraDevices.length === 0}
            className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg focus:ring-sky-500 focus:border-sky-500 p-2 disabled:bg-slate-600 disabled:cursor-not-allowed"
          >
            {cameraDevices.length === 0 && <option>No cameras found</option>}
            {cameraDevices.map(device => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label || `Camera ${device.deviceId.substring(0, 8)}`}
              </option>
            ))}
          </select>
        </div>
      </div>
      
      {/* Robot Control Section */}
      <div className="space-y-3">
        <h3 className="flex items-center text-xl font-bold text-white"><RobotIcon className="w-6 h-6 mr-2" />Robot Control</h3>
        <div className="bg-slate-700/50 p-3 rounded-lg flex justify-between items-center">
            <span className="font-semibold text-white">Dobot Status:</span>
            <StatusIndicator status={robotStatus} />
        </div>
        <button
          onClick={onConnectRobot}
          disabled={isRobotConnected}
          className="w-full flex items-center justify-center px-4 py-2 bg-sky-600 text-white font-semibold rounded-lg shadow-md hover:bg-sky-700 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
        >
          <PowerIcon className="w-5 h-5 mr-2" />
          {isRobotConnected ? 'Connected' : 'Connect to Robot'}
        </button>

        <div className="border-t border-slate-600 pt-3">
          <h4 className="text-sm font-semibold text-slate-400 mb-2">Automated Inspection</h4>
          <div className="grid grid-cols-2 gap-3">
              <button
                  onClick={onStartInspection}
                  disabled={!isRobotConnected || isRobotRunning || !selectedModelId}
                  className="w-full flex items-center justify-center px-4 py-2 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
              >
                  <PlayIcon className="w-5 h-5 mr-2" /> Start
              </button>
              <button
                  onClick={onStopInspection}
                  disabled={!isRobotRunning}
                  className="w-full flex items-center justify-center px-4 py-2 bg-red-600 text-white font-semibold rounded-lg shadow-md hover:bg-red-700 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
              >
                  <StopIcon className="w-5 h-5 mr-2" /> Stop
              </button>
          </div>
        </div>
        
        <div className="border-t border-slate-600 pt-3">
            <h4 className="text-sm font-semibold text-slate-400 mb-2">Manual Control</h4>
            <div className="grid grid-cols-2 gap-3">
                <button
                    onClick={onRobotHome}
                    disabled={!isRobotConnected}
                    className="w-full flex items-center justify-center px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
                >
                    <HomeIcon className="w-5 h-5 mr-2" /> Home
                </button>
                <button
                    onClick={onRobotTestSuction}
                    disabled={!isRobotConnected}
                    className={`w-full flex items-center justify-center px-4 py-2 font-semibold rounded-lg shadow-md disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors ${
                      isSuctionOn 
                        ? 'bg-rose-600 hover:bg-rose-700 text-white' 
                        : 'bg-slate-600 hover:bg-slate-500 text-white'
                    }`}
                >
                    <BeakerIcon className="w-5 h-5 mr-2" /> Suction {isSuctionOn ? 'Off' : 'On'}
                </button>
                <button
                    onClick={onRobotPick}
                    disabled={!isRobotConnected}
                    className="w-full flex items-center justify-center px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
                >
                    <ArrowDownTrayIcon className="w-5 h-5 mr-2" /> Pick Item
                </button>
                <button
                    onClick={onRobotPlace}
                    disabled={!isRobotConnected}
                    className="w-full flex items-center justify-center px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
                >
                    <ArrowUpTrayIcon className="w-5 h-5 mr-2" /> Place Item
                </button>
            </div>
        </div>
      </div>

      {/* AI Model Management Section */}
      <div className="space-y-3">
        <h3 className="flex items-center text-xl font-bold text-white"><AiChipIcon className="w-6 h-6 mr-2" />AI Model Management</h3>
        <div className="bg-slate-700/50 p-3 rounded-lg">
          <label htmlFor="model-select" className="block text-sm font-medium text-slate-300 mb-2">Active Model:</label>
          <select 
            id="model-select"
            value={selectedModelId || ''}
            onChange={(e) => onSelectModel(e.target.value)}
            className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg focus:ring-sky-500 focus:border-sky-500 p-2"
          >
            <option value="" disabled>Select a model</option>
            {models.map(model => (
              <option key={model.id} value={model.id}>{model.name}</option>
            ))}
          </select>
        </div>
        <input type="file" accept=".h5,.json" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
        <button
            onClick={handleUploadClick}
            className="w-full flex items-center justify-center px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg shadow-md hover:bg-slate-700 transition-colors"
        >
          <UploadIcon className="w-5 h-5 mr-2" />
          Upload Model
        </button>
        <p className="text-xs text-slate-400 text-center">
            Need to train a model? Try <a href="https://teachablemachine.withgoogle.com/" target="_blank" rel="noopener noreferrer" className="text-sky-400 hover:underline">Teachable Machine</a>.
        </p>
      </div>
      
      {/* Gemini Part Inspector */}
      <div className="space-y-3 flex-grow flex flex-col">
        <h3 className="flex items-center text-xl font-bold text-white"><SparklesIcon className="w-6 h-6 mr-2 text-yellow-400"/>Gemini Part Inspector</h3>
        <button
            onClick={onInspectPart}
            disabled={isInspecting}
            className="w-full flex items-center justify-center px-4 py-2 bg-purple-600 text-white font-semibold rounded-lg shadow-md hover:bg-purple-700 disabled:bg-slate-600 transition-colors"
        >
            <CameraIcon className="w-5 h-5 mr-2" />
            {isInspecting ? 'Analyzing...' : 'Capture & Inspect Part'}
        </button>
        <div className="bg-slate-900 p-3 rounded-lg flex-grow border border-slate-600 overflow-y-auto">
            <h4 className="font-semibold text-slate-200 mb-2">Analysis Report:</h4>
            {isInspecting ? (
                <p className="text-slate-400 animate-pulse">Gemini is analyzing the captured image...</p>
            ) : (
                <p className="text-slate-300 whitespace-pre-wrap text-sm">{geminiAnalysis || "Capture an image to see the Gemini analysis here."}</p>
            )}
        </div>
      </div>

    </div>
  );
};

export default ControlPanel;