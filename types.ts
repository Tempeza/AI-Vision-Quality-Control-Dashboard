
export enum ModelType {
  DETECTION = 'DETECTION',
  CLASSIFICATION = 'CLASSIFICATION',
}

export interface AIModel {
  id: string;
  name: string;
  file: File;
  type: ModelType;
}

export enum RobotStatus {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  CONNECTED = 'CONNECTED',
  RUNNING = 'RUNNING',
  ERROR = 'ERROR',
}

export enum LogType {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  SUCCESS = 'SUCCESS',
  SYSTEM = 'SYSTEM',
  ROBOT = 'ROBOT',
  AI = 'AI',
}

export interface LogEntry {
  id: number;
  timestamp: string;
  type: LogType;
  message: string;
}

export interface Detection {
  id: string;
  label: string;
  score: number;
  box: [number, number, number, number]; // [x, y, width, height]
}

export interface ClassificationResult {
  label: string;
  score: number;
}
