export type LogType = 'stdout' | 'stderr' | 'system';

export type SSEEventType = 
  | 'log'
  | 'connected'
  | 'heartbeat'
  | 'complete'
  | 'error';

export interface LogEntry {
  id: string;
  jobId: string;
  timestamp: Date;
  type: LogType;
  content: string;
  sequence: number;
}

export interface LogStreamConfig {
  bufferSize: number;
  heartbeatInterval: number;
  maxConnectionDuration: number;
  flushInterval: number;
}

export const DEFAULT_LOG_STREAM_CONFIG: LogStreamConfig = {
  bufferSize: 1000,
  heartbeatInterval: 15000,
  maxConnectionDuration: 3600000,
  flushInterval: 100,
};

export interface SSEMessage {
  event: SSEEventType;
  data: string;
  id?: string;
  retry?: number;
}

export interface LogStreamState {
  jobId: string;
  isActive: boolean;
  startedAt: Date;
  lastActivityAt: Date;
  subscriberCount: number;
  bufferedLogCount: number;
}

export interface StreamSubscriber {
  id: string;
  jobId: string;
  connectedAt: Date;
  lastHeartbeat: Date;
  onLog: (entry: LogEntry) => void;
  onComplete: (exitCode: number | null, signal?: string) => void;
  onError: (error: string) => void;
  cleanup: () => void;
}

export interface LogEmitOptions {
  type: LogType;
  content: string;
  timestamp?: Date;
}

export interface StreamCompleteData {
  exitCode: number | null;
  signal?: string;
  finalStats?: {
    totalLogs: number;
    durationMs: number;
  };
}

export function formatSSEMessage(message: SSEMessage): string {
  let formatted = '';
  
  if (message.event) {
    formatted += `event: ${message.event}\n`;
  }
  
  if (message.id) {
    formatted += `id: ${message.id}\n`;
  }
  
  if (message.retry !== undefined) {
    formatted += `retry: ${message.retry}\n`;
  }
  
  const dataLines = message.data.split('\n');
  for (const line of dataLines) {
    formatted += `data: ${line}\n`;
  }
  
  formatted += '\n';
  return formatted;
}

export function createLogEntry(
  jobId: string,
  type: LogType,
  content: string,
  sequence: number
): LogEntry {
  return {
    id: `${jobId}-${sequence}`,
    jobId,
    timestamp: new Date(),
    type,
    content,
    sequence,
  };
}
