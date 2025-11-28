import type { Logger } from 'pino';
import {
  type LogEntry,
  type LogStreamConfig,
  type StreamSubscriber,
  type LogStreamState,
  type LogType,
  type StreamCompleteData,
  DEFAULT_LOG_STREAM_CONFIG,
  createLogEntry,
} from './log-types.js';

interface JobStream {
  jobId: string;
  isActive: boolean;
  startedAt: Date;
  lastActivityAt: Date;
  subscribers: Map<string, StreamSubscriber>;
  buffer: LogEntry[];
  sequenceCounter: number;
  heartbeatInterval: NodeJS.Timeout | null;
}

export interface LogStreamManagerConfig {
  logger: Logger;
  config?: Partial<LogStreamConfig>;
}

export class LogStreamManager {
  private readonly streams: Map<string, JobStream> = new Map();
  private readonly config: LogStreamConfig;
  private readonly logger: Logger;

  constructor(options: LogStreamManagerConfig) {
    this.logger = options.logger;
    this.config = {
      ...DEFAULT_LOG_STREAM_CONFIG,
      ...options.config,
    };
  }

  createStream(jobId: string): void {
    if (this.streams.has(jobId)) {
      this.logger.debug({ jobId }, 'Stream already exists, reusing');
      return;
    }

    const stream: JobStream = {
      jobId,
      isActive: true,
      startedAt: new Date(),
      lastActivityAt: new Date(),
      subscribers: new Map(),
      buffer: [],
      sequenceCounter: 0,
      heartbeatInterval: null,
    };

    this.streams.set(jobId, stream);
    this.startHeartbeat(jobId);

    this.logger.info({ jobId }, 'Log stream created');
  }

  private startHeartbeat(jobId: string): void {
    const stream = this.streams.get(jobId);
    if (!stream) return;

    stream.heartbeatInterval = setInterval(() => {
      this.sendHeartbeat(jobId);
    }, this.config.heartbeatInterval);
  }

  private sendHeartbeat(jobId: string): void {
    const stream = this.streams.get(jobId);
    if (!stream || !stream.isActive) return;

    const now = new Date();
    stream.lastActivityAt = now;

    for (const [subscriberId, subscriber] of stream.subscribers) {
      try {
        const heartbeatEntry = createLogEntry(
          jobId,
          'system',
          'heartbeat',
          -1
        );
        subscriber.onLog(heartbeatEntry);
        subscriber.lastHeartbeat = now;
      } catch (error) {
        this.logger.warn({ jobId, subscriberId, error }, 'Failed to send heartbeat');
        this.removeSubscriber(jobId, subscriberId);
      }
    }
  }

  subscribe(
    jobId: string,
    subscriber: StreamSubscriber
  ): { success: boolean; bufferedLogs: LogEntry[] } {
    let stream = this.streams.get(jobId);
    
    if (!stream) {
      this.createStream(jobId);
      stream = this.streams.get(jobId);
    }

    if (!stream) {
      return { success: false, bufferedLogs: [] };
    }

    stream.subscribers.set(subscriber.id, subscriber);
    this.logger.info(
      { jobId, subscriberId: subscriber.id, totalSubscribers: stream.subscribers.size },
      'Subscriber added to log stream'
    );

    const bufferedLogs = [...stream.buffer];
    return { success: true, bufferedLogs };
  }

  removeSubscriber(jobId: string, subscriberId: string): void {
    const stream = this.streams.get(jobId);
    if (!stream) return;

    const subscriber = stream.subscribers.get(subscriberId);
    if (subscriber) {
      try {
        subscriber.cleanup();
      } catch (error) {
        this.logger.warn({ jobId, subscriberId, error }, 'Error during subscriber cleanup');
      }
      stream.subscribers.delete(subscriberId);
      this.logger.debug(
        { jobId, subscriberId, remainingSubscribers: stream.subscribers.size },
        'Subscriber removed from log stream'
      );
    }

    if (stream.subscribers.size === 0 && !stream.isActive) {
      this.cleanupStream(jobId);
    }
  }

  emit(jobId: string, type: LogType, content: string): void {
    const stream = this.streams.get(jobId);
    if (!stream) {
      this.createStream(jobId);
      this.emit(jobId, type, content);
      return;
    }

    const entry = createLogEntry(jobId, type, content, stream.sequenceCounter++);
    stream.lastActivityAt = new Date();

    stream.buffer.push(entry);
    if (stream.buffer.length > this.config.bufferSize) {
      stream.buffer.shift();
    }

    for (const [subscriberId, subscriber] of stream.subscribers) {
      try {
        subscriber.onLog(entry);
      } catch (error) {
        this.logger.warn({ jobId, subscriberId, error }, 'Failed to emit log to subscriber');
        this.removeSubscriber(jobId, subscriberId);
      }
    }
  }

  emitBatch(jobId: string, type: LogType, lines: string[]): void {
    for (const line of lines) {
      if (line.trim()) {
        this.emit(jobId, type, line);
      }
    }
  }

  complete(jobId: string, data: StreamCompleteData): void {
    const stream = this.streams.get(jobId);
    if (!stream) {
      this.logger.warn({ jobId }, 'Attempting to complete non-existent stream');
      return;
    }

    stream.isActive = false;

    const completionEntry = createLogEntry(
      jobId,
      'system',
      JSON.stringify({
        event: 'complete',
        exitCode: data.exitCode,
        signal: data.signal,
        stats: data.finalStats,
      }),
      stream.sequenceCounter++
    );
    stream.buffer.push(completionEntry);

    for (const [subscriberId, subscriber] of stream.subscribers) {
      try {
        subscriber.onComplete(data.exitCode, data.signal);
      } catch (error) {
        this.logger.warn({ jobId, subscriberId, error }, 'Failed to send completion to subscriber');
      }
    }

    this.logger.info(
      { jobId, exitCode: data.exitCode, signal: data.signal },
      'Log stream completed'
    );

    if (stream.heartbeatInterval) {
      clearInterval(stream.heartbeatInterval);
      stream.heartbeatInterval = null;
    }

    setTimeout(() => {
      this.cleanupStream(jobId);
    }, 30000);
  }

  error(jobId: string, errorMessage: string): void {
    const stream = this.streams.get(jobId);
    if (!stream) {
      this.logger.warn({ jobId }, 'Attempting to send error to non-existent stream');
      return;
    }

    const errorEntry = createLogEntry(
      jobId,
      'system',
      JSON.stringify({ event: 'error', message: errorMessage }),
      stream.sequenceCounter++
    );
    stream.buffer.push(errorEntry);

    for (const [subscriberId, subscriber] of stream.subscribers) {
      try {
        subscriber.onError(errorMessage);
      } catch (error) {
        this.logger.warn({ jobId, subscriberId, error }, 'Failed to send error to subscriber');
      }
    }

    stream.isActive = false;
    
    if (stream.heartbeatInterval) {
      clearInterval(stream.heartbeatInterval);
      stream.heartbeatInterval = null;
    }
  }

  getStreamState(jobId: string): LogStreamState | null {
    const stream = this.streams.get(jobId);
    if (!stream) return null;

    return {
      jobId: stream.jobId,
      isActive: stream.isActive,
      startedAt: stream.startedAt,
      lastActivityAt: stream.lastActivityAt,
      subscriberCount: stream.subscribers.size,
      bufferedLogCount: stream.buffer.length,
    };
  }

  hasActiveStream(jobId: string): boolean {
    const stream = this.streams.get(jobId);
    return stream !== undefined && stream.isActive;
  }

  getBufferedLogs(jobId: string): LogEntry[] {
    const stream = this.streams.get(jobId);
    if (!stream) return [];
    return [...stream.buffer];
  }

  private cleanupStream(jobId: string): void {
    const stream = this.streams.get(jobId);
    if (!stream) return;

    if (stream.heartbeatInterval) {
      clearInterval(stream.heartbeatInterval);
    }

    for (const [subscriberId] of stream.subscribers) {
      this.removeSubscriber(jobId, subscriberId);
    }

    this.streams.delete(jobId);
    this.logger.debug({ jobId }, 'Log stream cleaned up');
  }

  cleanup(): void {
    for (const [jobId] of this.streams) {
      this.cleanupStream(jobId);
    }
    this.logger.info('All log streams cleaned up');
  }

  getActiveStreamCount(): number {
    let count = 0;
    for (const stream of this.streams.values()) {
      if (stream.isActive) count++;
    }
    return count;
  }

  getTotalSubscriberCount(): number {
    let count = 0;
    for (const stream of this.streams.values()) {
      count += stream.subscribers.size;
    }
    return count;
  }
}
