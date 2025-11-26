import type { ProjectFile } from './index.js';

export interface StreamingStartedEvent {
  type: 'started';
  projectId: string;
  timestamp: string;
}

export interface StreamingGeneratingEvent {
  type: 'generating';
  message: string;
  progress?: number;
}

export interface StreamingFileCompletedEvent {
  type: 'file_completed';
  file: ProjectFile;
}

export interface StreamingCompletedEvent {
  type: 'completed';
  projectId: string;
  totalFiles: number;
  metadata: {
    language: string;
    framework?: string;
    libraries?: string[];
    estimatedSize?: string;
  };
  downloadUrl?: string;
}

export interface StreamingErrorEvent {
  type: 'error';
  message: string;
  code: string;
}

export type StreamingEvent =
  | StreamingStartedEvent
  | StreamingGeneratingEvent
  | StreamingFileCompletedEvent
  | StreamingCompletedEvent
  | StreamingErrorEvent;

export type SSEEventName = 'progress' | 'file' | 'complete' | 'error' | 'heartbeat';

export interface SSEMessage {
  event: SSEEventName;
  data: StreamingEvent | { type: 'heartbeat'; timestamp: string };
}

export function formatSSEMessage(event: SSEEventName, data: object): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export const STREAMING_CONFIG = {
  HEARTBEAT_INTERVAL_MS: 15000,
  GENERATION_TIMEOUT_MS: 60000,
  CONTENT_TYPE: 'text/event-stream',
  CACHE_CONTROL: 'no-cache',
  CONNECTION: 'keep-alive',
} as const;
