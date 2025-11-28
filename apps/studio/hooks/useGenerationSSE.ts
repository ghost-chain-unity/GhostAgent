import { useState, useEffect, useRef, useCallback } from 'react';

export type JobStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled' | 'timeout';
export type LogType = 'stdout' | 'stderr' | 'system';
export type GenerationStage = 'initializing' | 'generating' | 'validating' | 'finalizing' | 'complete' | 'error';

export interface LogEntry {
  id: string;
  type: LogType;
  content: string;
  timestamp: string;
  sequence: number;
  buffered?: boolean;
}

export interface GenerationState {
  jobId: string | null;
  status: JobStatus;
  stage: GenerationStage;
  logs: LogEntry[];
  progress: number;
  currentFile: string | null;
  error: string | null;
  exitCode: number | null;
  signal?: string;
  startedAt: Date | null;
  completedAt: Date | null;
  isConnected: boolean;
  isConnecting: boolean;
}

export interface UseGenerationSSEOptions {
  baseUrl?: string;
  autoReconnect?: boolean;
  maxReconnectAttempts?: number;
  reconnectInterval?: number;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onLog?: (entry: LogEntry) => void;
  onComplete?: (exitCode: number | null, signal?: string) => void;
  onError?: (error: string) => void;
  onStageChange?: (stage: GenerationStage) => void;
}

const DEFAULT_OPTIONS: Required<Omit<UseGenerationSSEOptions, 'onConnect' | 'onDisconnect' | 'onLog' | 'onComplete' | 'onError' | 'onStageChange'>> = {
  baseUrl: '/api/v1/sandbox',
  autoReconnect: true,
  maxReconnectAttempts: 5,
  reconnectInterval: 3000,
};

const INITIAL_STATE: GenerationState = {
  jobId: null,
  status: 'pending',
  stage: 'initializing',
  logs: [],
  progress: 0,
  currentFile: null,
  error: null,
  exitCode: null,
  signal: undefined,
  startedAt: null,
  completedAt: null,
  isConnected: false,
  isConnecting: false,
};

function parseStageFromLog(content: string): GenerationStage | null {
  const lowerContent = content.toLowerCase();
  if (lowerContent.includes('initializing') || lowerContent.includes('starting')) {
    return 'initializing';
  }
  if (lowerContent.includes('generating') || lowerContent.includes('creating') || lowerContent.includes('building')) {
    return 'generating';
  }
  if (lowerContent.includes('validating') || lowerContent.includes('checking') || lowerContent.includes('testing')) {
    return 'validating';
  }
  if (lowerContent.includes('finalizing') || lowerContent.includes('finishing') || lowerContent.includes('completing')) {
    return 'finalizing';
  }
  return null;
}

function parseCurrentFileFromLog(content: string): string | null {
  const filePatterns = [
    /(?:creating|generating|writing|processing)\s+(?:file\s+)?[`"']?([^\s`"']+\.[a-z]+)[`"']?/i,
    /(?:file|path):\s*[`"']?([^\s`"']+\.[a-z]+)[`"']?/i,
    /^[→>]\s*([^\s]+\.[a-z]+)/i,
  ];

  for (const pattern of filePatterns) {
    const match = content.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }
  return null;
}

function calculateProgress(stage: GenerationStage, logCount: number): number {
  const stageProgress: Record<GenerationStage, number> = {
    initializing: 10,
    generating: 50,
    validating: 75,
    finalizing: 90,
    complete: 100,
    error: 0,
  };

  const baseProgress = stageProgress[stage] || 0;
  const logBonus = Math.min(logCount * 0.5, 20);
  return Math.min(baseProgress + logBonus, stage === 'complete' ? 100 : 95);
}

export function useGenerationSSE(options: UseGenerationSSEOptions = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const [state, setState] = useState<GenerationState>(INITIAL_STATE);
  
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const mountedRef = useRef(true);
  const lastSequenceRef = useRef<number>(0);

  const cleanup = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  const disconnect = useCallback(() => {
    cleanup();
    if (mountedRef.current) {
      setState(prev => ({
        ...prev,
        isConnected: false,
        isConnecting: false,
      }));
    }
    options.onDisconnect?.();
  }, [cleanup, options]);

  const connect = useCallback((jobId: string, fromSequence?: number) => {
    if (!jobId) return;

    cleanup();
    reconnectAttemptRef.current = 0;
    lastSequenceRef.current = fromSequence ?? 0;

    if (mountedRef.current) {
      setState(prev => ({
        ...prev,
        jobId,
        isConnecting: true,
        error: null,
        startedAt: prev.startedAt || new Date(),
      }));
    }

    const url = new URL(`${opts.baseUrl}/jobs/${jobId}/logs`, window.location.origin);
    if (fromSequence !== undefined) {
      url.searchParams.set('from_sequence', String(fromSequence));
    }

    const eventSource = new EventSource(url.toString());
    eventSourceRef.current = eventSource;

    eventSource.addEventListener('connected', (event) => {
      if (!mountedRef.current) return;
      reconnectAttemptRef.current = 0;
      setState(prev => ({
        ...prev,
        isConnected: true,
        isConnecting: false,
      }));
      options.onConnect?.();
    });

    eventSource.addEventListener('log', (event) => {
      if (!mountedRef.current) return;
      try {
        const data = JSON.parse(event.data) as LogEntry;
        lastSequenceRef.current = Math.max(lastSequenceRef.current, data.sequence);

        const detectedStage = parseStageFromLog(data.content);
        const detectedFile = parseCurrentFileFromLog(data.content);

        setState(prev => {
          const newLogs = [...prev.logs, data];
          const newStage = detectedStage || prev.stage;
          const newFile = detectedFile || prev.currentFile;
          const newProgress = calculateProgress(newStage, newLogs.length);

          if (detectedStage && detectedStage !== prev.stage) {
            options.onStageChange?.(detectedStage);
          }

          return {
            ...prev,
            logs: newLogs,
            stage: newStage,
            currentFile: newFile,
            progress: newProgress,
            status: 'running',
          };
        });
        options.onLog?.(data);
      } catch (e) {
        console.error('Failed to parse log event:', e);
      }
    });

    eventSource.addEventListener('heartbeat', () => {
      if (!mountedRef.current) return;
      reconnectAttemptRef.current = 0;
    });

    eventSource.addEventListener('complete', (event) => {
      if (!mountedRef.current) return;
      try {
        const data = JSON.parse(event.data) as {
          exitCode: number | null;
          signal?: string;
          status?: string;
          timestamp: string;
        };

        const finalStatus: JobStatus = data.status as JobStatus || 
          (data.exitCode === 0 ? 'completed' : 'failed');

        setState(prev => ({
          ...prev,
          status: finalStatus,
          stage: finalStatus === 'completed' ? 'complete' : 'error',
          progress: finalStatus === 'completed' ? 100 : prev.progress,
          exitCode: data.exitCode,
          signal: data.signal,
          completedAt: new Date(),
          isConnected: false,
        }));

        options.onComplete?.(data.exitCode, data.signal);
        cleanup();
      } catch (e) {
        console.error('Failed to parse complete event:', e);
      }
    });

    eventSource.addEventListener('error', (event) => {
      if (!mountedRef.current) return;
      
      let errorMessage = 'Connection error';
      if (event instanceof MessageEvent && event.data) {
        try {
          const data = JSON.parse(event.data);
          errorMessage = data.message || errorMessage;
        } catch (e) {
          errorMessage = event.data || errorMessage;
        }
      }

      if (eventSource.readyState === EventSource.CLOSED) {
        setState(prev => ({
          ...prev,
          isConnected: false,
          isConnecting: false,
        }));

        if (opts.autoReconnect && reconnectAttemptRef.current < opts.maxReconnectAttempts) {
          reconnectAttemptRef.current++;
          reconnectTimeoutRef.current = setTimeout(() => {
            if (mountedRef.current && state.jobId) {
              connect(state.jobId, lastSequenceRef.current);
            }
          }, opts.reconnectInterval);
        } else {
          setState(prev => ({
            ...prev,
            error: errorMessage,
            stage: 'error',
          }));
          options.onError?.(errorMessage);
        }
      }
    });

    eventSource.onerror = () => {
      if (!mountedRef.current) return;
      if (eventSource.readyState === EventSource.CLOSED) {
        setState(prev => ({
          ...prev,
          isConnected: false,
          isConnecting: false,
        }));
      }
    };
  }, [cleanup, opts, options, state.jobId]);

  const reset = useCallback(() => {
    cleanup();
    if (mountedRef.current) {
      setState(INITIAL_STATE);
    }
    lastSequenceRef.current = 0;
    reconnectAttemptRef.current = 0;
  }, [cleanup]);

  const clearLogs = useCallback(() => {
    if (mountedRef.current) {
      setState(prev => ({ ...prev, logs: [] }));
    }
  }, []);

  const retry = useCallback(() => {
    if (state.jobId) {
      setState(prev => ({
        ...prev,
        error: null,
        stage: 'initializing',
        status: 'pending',
      }));
      connect(state.jobId);
    }
  }, [state.jobId, connect]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cleanup();
    };
  }, [cleanup]);

  const elapsedTime = state.startedAt
    ? Math.floor((Date.now() - state.startedAt.getTime()) / 1000)
    : 0;

  return {
    ...state,
    elapsedTime,
    connect,
    disconnect,
    reset,
    clearLogs,
    retry,
    reconnectAttempts: reconnectAttemptRef.current,
    maxReconnectAttempts: opts.maxReconnectAttempts,
  };
}

export type UseGenerationSSEReturn = ReturnType<typeof useGenerationSSE>;
