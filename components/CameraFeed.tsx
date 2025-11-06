import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Detection, ClassificationResult, ModelType } from '../types';
import { CameraIcon } from './icons';

interface CameraFeedProps {
  detections: Detection[];
  classifications: ClassificationResult[];
  modelType: ModelType | null;
  onFrameCapture: (dataUrl: string) => void;
  captureTrigger: boolean;
  selectedCameraId: string;
}

const COLORS = [
  '#facc15', // yellow-400
  '#34d399', // emerald-400
  '#ec4899', // pink-500
  '#ef4444', // red-500
  '#60a5fa', // blue-400
  '#a78bfa', // violet-400
  '#2dd4bf', // teal-400
  '#fb923c', // orange-400
];

const getColorForLabel = (label: string): string => {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = label.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash % COLORS.length);
  return COLORS[index];
};


const CameraFeed: React.FC<CameraFeedProps> = ({ detections, classifications, modelType, onFrameCapture, captureTrigger, selectedCameraId }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);

  const startCamera = useCallback(async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    setIsCameraReady(false);
    setError(null);

    if (!selectedCameraId) {
        setError("No camera selected.");
        return;
    }

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const constraints: MediaStreamConstraints = {
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            deviceId: { exact: selectedCameraId }
          }
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          streamRef.current = stream;
          setIsCameraReady(true);
        }
      } else {
        setError("Your browser does not support camera access.");
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Could not access the camera. Check permissions or try another device.");
    }
  }, [selectedCameraId]);

  const captureFrame = useCallback(() => {
    if (videoRef.current && canvasRef.current && isCameraReady) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        const base64Data = dataUrl.split(',')[1];
        onFrameCapture(base64Data);
      }
    }
  }, [isCameraReady, onFrameCapture]);

  useEffect(() => {
    startCamera();
    return () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }
    }
  }, [startCamera]);
  
  useEffect(() => {
      if(captureTrigger) {
          captureFrame();
      }
  }, [captureTrigger, captureFrame]);

  useEffect(() => {
    if (isCameraReady && videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      
      let animationFrameId: number;
      
      const render = () => {
        if (ctx && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          if (modelType === ModelType.DETECTION) {
            detections.forEach(det => {
              const color = getColorForLabel(det.label);
              
              ctx.strokeStyle = color;
              ctx.lineWidth = 3;
              ctx.strokeRect(det.box[0], det.box[1], det.box[2], det.box[3]);
              
              const text = `${det.label} (${(det.score * 100).toFixed(0)}%)`;
              ctx.font = 'bold 15px sans-serif';
              
              const textMetrics = ctx.measureText(text);
              const textWidth = textMetrics.width;
              const textHeight = 21;
              const padding = 5;

              let textX = det.box[0];
              let textY = det.box[1] - textHeight;

              if (textY < 0) textY = det.box[1] + 5;
              
              ctx.fillStyle = color;
              ctx.fillRect(textX, textY, textWidth + (padding * 2), textHeight);

              ctx.fillStyle = '#ffffff';
              ctx.fillText(text, textX + padding, textY + 15);
            });
          } else if (modelType === ModelType.CLASSIFICATION && classifications.length > 0) {
            const topResult = classifications.reduce((prev, current) => (prev.score > current.score) ? prev : current);

            if (topResult && topResult.score > 0.5) { 
              const color = getColorForLabel(topResult.label);
              
              const boxMargin = 4;
              const box = [boxMargin, boxMargin, canvas.width - (boxMargin * 2), canvas.height - (boxMargin * 2)];
              
              ctx.strokeStyle = color;
              ctx.lineWidth = 4;
              ctx.strokeRect(box[0], box[1], box[2], box[3]);
              
              const text = `${topResult.label} (${(topResult.score * 100).toFixed(0)}%)`;
              ctx.font = 'bold 18px sans-serif';
              
              const textMetrics = ctx.measureText(text);
              const textWidth = textMetrics.width;
              const textHeight = 24;
              const padding = 6;

              const textX = box[0];
              const textY = box[0]; 

              ctx.fillStyle = color;
              ctx.fillRect(textX, textY, textWidth + (padding * 2), textHeight);

              ctx.fillStyle = '#ffffff';
              ctx.fillText(text, textX + padding, textY + 18);
            }
          }
        }
        animationFrameId = requestAnimationFrame(render);
      };
      render();
      
      return () => cancelAnimationFrame(animationFrameId);
    }
  }, [detections, classifications, isCameraReady, modelType]);

  return (
    <div className="relative w-full h-full bg-slate-950 rounded-lg shadow-lg overflow-hidden border-2 border-slate-700">
      <video ref={videoRef} autoPlay playsInline muted className="absolute top-0 left-0 w-full h-full object-cover" />
      <canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full object-cover" />
      {!isCameraReady && (
        <div className="absolute inset-0 bg-black bg-opacity-70 flex flex-col items-center justify-center text-white">
          <CameraIcon className="w-16 h-16 text-slate-500 mb-4" />
          {error ? (
            <p className="text-red-400 text-lg">{error}</p>
          ) : (
            <p className="text-lg">Initializing Camera...</p>
          )}
        </div>
      )}
    </div>
  );
};

export default CameraFeed;