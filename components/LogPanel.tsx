import React, { useRef, useEffect } from 'react';
import { LogEntry, LogType } from '../types';

interface LogPanelProps {
  logs: LogEntry[];
}

const getLogTypeClass = (type: LogType): string => {
  switch (type) {
    case LogType.ERROR: return 'text-red-400';
    case LogType.WARN: return 'text-yellow-400';
    case LogType.SUCCESS: return 'text-green-400';
    case LogType.AI: return 'text-purple-400';
    case LogType.ROBOT: return 'text-sky-400';
    case LogType.SYSTEM: return 'text-slate-400';
    case LogType.INFO:
    default:
      return 'text-slate-200';
  }
};

const getLogTypePrefix = (type: LogType): string => {
  switch (type) {
    case LogType.ERROR: return '[ERR]';
    case LogType.WARN: return '[WRN]';
    case LogType.SUCCESS: return '[OK]';
    case LogType.AI: return '[AI]';
    case LogType.ROBOT: return '[RBT]';
    case LogType.SYSTEM: return '[SYS]';
    case LogType.INFO: return '[INFO]';
    default: return '[LOG]';
  }
}

const LogPanel: React.FC<LogPanelProps> = ({ logs }) => {
    const logContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (logContainerRef.current) {
            logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
    }, [logs]);


  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg shadow-inner h-full flex flex-col">
      <h3 className="text-lg font-semibold text-slate-100 p-3 border-b border-slate-700">Event Log</h3>
      <div ref={logContainerRef} className="flex-grow p-3 overflow-y-auto font-mono text-sm space-y-1">
        {logs.map(log => (
          <div key={log.id} className={`flex items-start ${getLogTypeClass(log.type)}`}>
            <span className="text-slate-500 mr-2">{log.timestamp}</span>
            <span className="font-bold mr-2">{getLogTypePrefix(log.type)}</span>
            <p className="flex-1 whitespace-pre-wrap break-words">{log.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LogPanel;