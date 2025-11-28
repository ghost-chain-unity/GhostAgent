import * as React from 'react';
import {
  PlayIcon,
  StopIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  DocumentIcon,
  CpuChipIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { GenerationLogs } from './generation-logs';
import {
  useGenerationSSE,
  type UseGenerationSSEOptions,
  type GenerationStage,
  type JobStatus,
} from '../../hooks/useGenerationSSE';

export interface GenerationProgressProps {
  jobId: string | null;
  className?: string;
  variant?: 'default' | 'brutal' | 'glass';
  sseOptions?: UseGenerationSSEOptions;
  onCancel?: () => void;
  onRetry?: () => void;
  onComplete?: (exitCode: number | null) => void;
  showLogs?: boolean;
  logsMaxHeight?: string;
}

const containerVariants = cva(
  'relative overflow-hidden transition-all',
  {
    variants: {
      variant: {
        default: 'rounded-xl border border-border bg-card shadow-sm',
        brutal: 'brutal-border bg-white dark:bg-brutal-black shadow-brutal',
        glass: 'rounded-xl glass-card border border-neon-purple/20',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const STAGE_CONFIG: Record<GenerationStage, {
  label: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
}> = {
  initializing: {
    label: 'Initializing',
    icon: CpuChipIcon,
    color: 'text-blue-500',
    bgColor: 'bg-blue-500',
  },
  generating: {
    label: 'Generating',
    icon: CpuChipIcon,
    color: 'text-purple-500',
    bgColor: 'bg-purple-500',
  },
  validating: {
    label: 'Validating',
    icon: CheckCircleIcon,
    color: 'text-yellow-500',
    bgColor: 'bg-yellow-500',
  },
  finalizing: {
    label: 'Finalizing',
    icon: DocumentIcon,
    color: 'text-cyan-500',
    bgColor: 'bg-cyan-500',
  },
  complete: {
    label: 'Complete',
    icon: CheckCircleIcon,
    color: 'text-green-500',
    bgColor: 'bg-green-500',
  },
  error: {
    label: 'Error',
    icon: XCircleIcon,
    color: 'text-red-500',
    bgColor: 'bg-red-500',
  },
};

const STAGES: GenerationStage[] = ['initializing', 'generating', 'validating', 'finalizing'];

function formatElapsedTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins > 0) {
    return `${mins}m ${secs}s`;
  }
  return `${secs}s`;
}

function StageIndicator({
  currentStage,
  variant = 'default',
}: {
  currentStage: GenerationStage;
  variant?: 'default' | 'brutal' | 'glass';
}): JSX.Element {
  const isBrutal = variant === 'brutal';
  const currentIndex = STAGES.indexOf(currentStage);
  const isError = currentStage === 'error';
  const isComplete = currentStage === 'complete';

  return (
    <div className="flex items-center justify-between mb-6">
      {STAGES.map((stage, index) => {
        const config = STAGE_CONFIG[stage];
        const isActive = index === currentIndex && !isError && !isComplete;
        const isPast = index < currentIndex || isComplete;
        const Icon = config.icon;

        return (
          <React.Fragment key={stage}>
            <div className="flex flex-col items-center gap-2">
              <div
                className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center transition-all',
                  isPast && 'bg-green-500 text-white',
                  isActive && `${config.bgColor} text-white animate-pulse`,
                  !isPast && !isActive && (isBrutal ? 'bg-brutal-black/10' : 'bg-muted'),
                  isError && index === currentIndex && 'bg-red-500 text-white'
                )}
              >
                {isPast ? (
                  <CheckCircleIcon className="w-5 h-5" />
                ) : (
                  <Icon className="w-5 h-5" />
                )}
              </div>
              <span
                className={cn(
                  'text-xs font-medium',
                  isActive && config.color,
                  isPast && 'text-green-500',
                  !isPast && !isActive && (isBrutal ? 'text-brutal-black/50' : 'text-muted-foreground')
                )}
              >
                {config.label}
              </span>
            </div>
            {index < STAGES.length - 1 && (
              <div
                className={cn(
                  'flex-1 h-1 mx-2 rounded-full transition-all',
                  isPast ? 'bg-green-500' : (isBrutal ? 'bg-brutal-black/10' : 'bg-muted')
                )}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function GenerationProgress({
  jobId,
  className,
  variant = 'default',
  sseOptions,
  onCancel,
  onRetry,
  onComplete,
  showLogs = true,
  logsMaxHeight = '300px',
}: GenerationProgressProps): JSX.Element {
  const [elapsedTimer, setElapsedTimer] = React.useState(0);

  const {
    status,
    stage,
    logs,
    progress,
    currentFile,
    error,
    exitCode,
    startedAt,
    isConnected,
    isConnecting,
    connect,
    disconnect,
    reset,
    clearLogs,
    retry,
  } = useGenerationSSE({
    ...sseOptions,
    onComplete: (code, signal) => {
      sseOptions?.onComplete?.(code, signal);
      onComplete?.(code);
    },
  });

  React.useEffect(() => {
    if (jobId && !isConnected && !isConnecting && status !== 'completed' && status !== 'failed') {
      connect(jobId);
    }
  }, [jobId, isConnected, isConnecting, status, connect]);

  React.useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (startedAt && status === 'running') {
      interval = setInterval(() => {
        setElapsedTimer(Math.floor((Date.now() - startedAt.getTime()) / 1000));
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [startedAt, status]);

  const handleCancel = () => {
    disconnect();
    onCancel?.();
  };

  const handleRetry = () => {
    reset();
    if (jobId) {
      connect(jobId);
    }
    onRetry?.();
    retry();
  };

  const isBrutal = variant === 'brutal';
  const isRunning = status === 'running' || status === 'pending';
  const isError = status === 'failed' || status === 'timeout' || status === 'cancelled';
  const isSuccess = status === 'completed' && exitCode === 0;
  const stageConfig = STAGE_CONFIG[stage];

  return (
    <div className={cn(containerVariants({ variant }), className)}>
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'w-10 h-10 rounded-full flex items-center justify-center',
                isSuccess && 'bg-green-500/20',
                isError && 'bg-red-500/20',
                isRunning && 'bg-purple-500/20'
              )}
            >
              {isSuccess && <CheckCircleIcon className="w-6 h-6 text-green-500" />}
              {isError && <XCircleIcon className="w-6 h-6 text-red-500" />}
              {isRunning && (
                <ArrowPathIcon className="w-6 h-6 text-purple-500 animate-spin" />
              )}
            </div>
            <div>
              <h3
                className={cn(
                  'font-bold text-lg',
                  isBrutal ? 'text-brutal-black dark:text-brutal-white' : 'text-foreground'
                )}
              >
                {isSuccess ? 'Generation Complete' : isError ? 'Generation Failed' : stageConfig.label}
              </h3>
              <p
                className={cn(
                  'text-sm',
                  isBrutal ? 'text-brutal-black/60 dark:text-brutal-white/60' : 'text-muted-foreground'
                )}
              >
                {isSuccess ? 'Your project has been generated successfully.' :
                  isError ? (error || 'An error occurred during generation.') :
                    `Processing your project...`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isRunning && onCancel && (
              <Button
                variant={isBrutal ? 'brutal-outline' : 'outline'}
                size="sm"
                onClick={handleCancel}
              >
                <StopIcon className="w-4 h-4 mr-1" />
                Cancel
              </Button>
            )}
            {isError && (
              <Button
                variant={isBrutal ? 'brutal' : 'default'}
                size="sm"
                onClick={handleRetry}
              >
                <ArrowPathIcon className="w-4 h-4 mr-1" />
                Retry
              </Button>
            )}
          </div>
        </div>

        <StageIndicator currentStage={stage} variant={variant} />

        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span
              className={cn(
                'text-sm font-medium',
                isBrutal ? 'text-brutal-black dark:text-brutal-white' : 'text-foreground'
              )}
            >
              Progress
            </span>
            <span
              className={cn(
                'text-sm font-mono',
                isBrutal ? 'text-brutal-black/60 dark:text-brutal-white/60' : 'text-muted-foreground'
              )}
            >
              {Math.round(progress)}%
            </span>
          </div>
          <div
            className={cn(
              'h-3 rounded-full overflow-hidden',
              isBrutal ? 'bg-brutal-black/10 dark:bg-brutal-white/10' : 'bg-muted'
            )}
          >
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500 ease-out',
                isSuccess && 'bg-green-500',
                isError && 'bg-red-500',
                isRunning && 'bg-gradient-to-r from-purple-500 to-pink-500'
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div
            className={cn(
              'flex items-center gap-3 p-3 rounded-lg',
              isBrutal ? 'bg-brutal-black/5 dark:bg-brutal-white/5' : 'bg-muted/50'
            )}
          >
            <ClockIcon
              className={cn(
                'w-5 h-5',
                isBrutal ? 'text-brutal-black/60 dark:text-brutal-white/60' : 'text-muted-foreground'
              )}
            />
            <div>
              <p
                className={cn(
                  'text-xs',
                  isBrutal ? 'text-brutal-black/60 dark:text-brutal-white/60' : 'text-muted-foreground'
                )}
              >
                Elapsed Time
              </p>
              <p
                className={cn(
                  'font-mono font-medium',
                  isBrutal ? 'text-brutal-black dark:text-brutal-white' : 'text-foreground'
                )}
              >
                {formatElapsedTime(elapsedTimer)}
              </p>
            </div>
          </div>

          <div
            className={cn(
              'flex items-center gap-3 p-3 rounded-lg',
              isBrutal ? 'bg-brutal-black/5 dark:bg-brutal-white/5' : 'bg-muted/50'
            )}
          >
            <DocumentIcon
              className={cn(
                'w-5 h-5',
                isBrutal ? 'text-brutal-black/60 dark:text-brutal-white/60' : 'text-muted-foreground'
              )}
            />
            <div>
              <p
                className={cn(
                  'text-xs',
                  isBrutal ? 'text-brutal-black/60 dark:text-brutal-white/60' : 'text-muted-foreground'
                )}
              >
                Current File
              </p>
              <p
                className={cn(
                  'font-mono font-medium text-sm truncate max-w-[150px]',
                  isBrutal ? 'text-brutal-black dark:text-brutal-white' : 'text-foreground'
                )}
                title={currentFile || 'None'}
              >
                {currentFile || 'None'}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div
            className={cn(
              'flex items-start gap-3 p-4 rounded-lg mb-6',
              'bg-red-500/10 border border-red-500/30'
            )}
          >
            <ExclamationTriangleIcon className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-red-500">Error Details</p>
              <p className="text-sm text-red-400 mt-1 break-words">{error}</p>
              {exitCode !== null && (
                <p className="text-xs text-red-400/70 mt-1">Exit code: {exitCode}</p>
              )}
            </div>
          </div>
        )}

        {!isConnected && isRunning && !isConnecting && (
          <div
            className={cn(
              'flex items-center gap-2 p-3 rounded-lg mb-6',
              'bg-yellow-500/10 border border-yellow-500/30'
            )}
          >
            <ExclamationTriangleIcon className="w-4 h-4 text-yellow-500" />
            <span className="text-sm text-yellow-500">Reconnecting to server...</span>
          </div>
        )}
      </div>

      {showLogs && (
        <GenerationLogs
          logs={logs}
          variant={variant}
          maxHeight={logsMaxHeight}
          onClear={clearLogs}
          title="Generation Output"
        />
      )}
    </div>
  );
}

export { GenerationProgress, StageIndicator };
export type { GenerationStage, JobStatus };
