import * as React from 'react';
import {
  DocumentDuplicateIcon,
  TrashIcon,
  CheckIcon,
  ChevronDownIcon,
  ArrowDownIcon,
} from '@heroicons/react/24/outline';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';
import type { LogEntry, LogType } from '../../hooks/useGenerationSSE';

export interface GenerationLogsProps {
  logs: LogEntry[];
  className?: string;
  variant?: 'default' | 'brutal' | 'glass';
  maxHeight?: string;
  showTimestamps?: boolean;
  showLineNumbers?: boolean;
  autoScroll?: boolean;
  onClear?: () => void;
  title?: string;
}

const containerVariants = cva(
  'relative overflow-hidden transition-all flex flex-col',
  {
    variants: {
      variant: {
        default: 'rounded-xl border border-border bg-card/50 backdrop-blur-sm shadow-sm',
        brutal: 'brutal-border bg-white dark:bg-brutal-black shadow-brutal',
        glass: 'rounded-xl glass-card border border-neon-purple/20',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const headerVariants = cva(
  'flex items-center justify-between px-4 py-2 border-b flex-shrink-0',
  {
    variants: {
      variant: {
        default: 'border-border bg-muted/30',
        brutal: 'border-brutal-black bg-brutal-yellow',
        glass: 'border-neon-purple/20 bg-neon-purple/5',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const LOG_TYPE_STYLES: Record<LogType, { color: string; icon: string; label: string }> = {
  stdout: {
    color: 'text-green-400 dark:text-green-300',
    icon: '→',
    label: 'info',
  },
  stderr: {
    color: 'text-red-400 dark:text-red-300',
    icon: '✗',
    label: 'error',
  },
  system: {
    color: 'text-blue-400 dark:text-blue-300',
    icon: '●',
    label: 'system',
  },
};

function getLogLevelFromContent(content: string, type: LogType): 'info' | 'warn' | 'error' | 'success' {
  const lowerContent = content.toLowerCase();
  if (type === 'stderr' || lowerContent.includes('error') || lowerContent.includes('failed')) {
    return 'error';
  }
  if (lowerContent.includes('warn') || lowerContent.includes('warning')) {
    return 'warn';
  }
  if (lowerContent.includes('success') || lowerContent.includes('completed') || lowerContent.includes('done')) {
    return 'success';
  }
  return 'info';
}

const LOG_LEVEL_COLORS: Record<string, string> = {
  info: 'text-gray-300',
  warn: 'text-yellow-400',
  error: 'text-red-400',
  success: 'text-green-400',
};

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function GenerationLogs({
  logs,
  className,
  variant = 'default',
  maxHeight = '400px',
  showTimestamps = true,
  showLineNumbers = true,
  autoScroll = true,
  onClear,
  title = 'Output',
}: GenerationLogsProps): JSX.Element {
  const [copied, setCopied] = React.useState(false);
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = React.useState(autoScroll);
  const [showScrollButton, setShowScrollButton] = React.useState(false);
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);

  const handleScroll = React.useCallback(() => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 50;
    setIsAutoScrollEnabled(isNearBottom);
    setShowScrollButton(!isNearBottom && logs.length > 0);
  }, [logs.length]);

  React.useEffect(() => {
    if (isAutoScrollEnabled && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isAutoScrollEnabled]);

  const scrollToBottom = React.useCallback(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
      setIsAutoScrollEnabled(true);
    }
  }, []);

  const handleCopy = async () => {
    try {
      const text = logs.map(log => {
        const timestamp = showTimestamps ? `[${formatTimestamp(log.timestamp)}] ` : '';
        return `${timestamp}${log.content}`;
      }).join('\n');
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy logs:', err);
    }
  };

  const isBrutal = variant === 'brutal';

  return (
    <div className={cn(containerVariants({ variant }), className)}>
      <div className={headerVariants({ variant })}>
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
          </div>
          <span className={cn(
            'text-xs font-mono font-semibold uppercase tracking-wider',
            isBrutal ? 'text-brutal-black' : 'text-muted-foreground'
          )}>
            {title}
          </span>
          <span className={cn(
            'text-xs font-mono',
            isBrutal ? 'text-brutal-black/60' : 'text-muted-foreground/60'
          )}>
            {logs.length} {logs.length === 1 ? 'line' : 'lines'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {onClear && (
            <button
              onClick={onClear}
              className={cn(
                'rounded p-1.5 transition-colors',
                isBrutal ? 'hover:bg-brutal-black/10' : 'hover:bg-muted'
              )}
              title="Clear logs"
            >
              <TrashIcon className={cn(
                'h-4 w-4',
                isBrutal ? 'text-brutal-black' : 'text-muted-foreground'
              )} />
            </button>
          )}
          <button
            onClick={handleCopy}
            className={cn(
              'rounded p-1.5 transition-colors',
              isBrutal ? 'hover:bg-brutal-black/10' : 'hover:bg-muted'
            )}
            title="Copy logs"
          >
            {copied ? (
              <CheckIcon className="h-4 w-4 text-green-500" />
            ) : (
              <DocumentDuplicateIcon className={cn(
                'h-4 w-4',
                isBrutal ? 'text-brutal-black' : 'text-muted-foreground'
              )} />
            )}
          </button>
        </div>
      </div>

      <div className="relative flex-1">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className={cn(
            'overflow-y-auto overflow-x-auto font-mono text-sm',
            isBrutal ? 'bg-brutal-black' : 'bg-gray-900'
          )}
          style={{ maxHeight }}
        >
          {logs.length === 0 ? (
            <div className={cn(
              'flex items-center justify-center h-32 text-gray-500'
            )}>
              <span className="text-sm">Waiting for output...</span>
            </div>
          ) : (
            <div className="p-4 space-y-0.5">
              {logs.map((log, index) => {
                const level = getLogLevelFromContent(log.content, log.type);
                const typeStyle = LOG_TYPE_STYLES[log.type];
                
                return (
                  <div
                    key={log.id || index}
                    className="flex items-start gap-2 group hover:bg-white/5 rounded px-1 -mx-1"
                  >
                    {showLineNumbers && (
                      <span className="text-gray-600 select-none w-8 text-right flex-shrink-0">
                        {index + 1}
                      </span>
                    )}
                    {showTimestamps && (
                      <span className="text-gray-500 select-none flex-shrink-0">
                        {formatTimestamp(log.timestamp)}
                      </span>
                    )}
                    <span className={cn(typeStyle.color, 'flex-shrink-0')}>
                      {typeStyle.icon}
                    </span>
                    <span className={cn(
                      'flex-1 whitespace-pre-wrap break-all',
                      LOG_LEVEL_COLORS[level]
                    )}>
                      {log.content}
                    </span>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {showScrollButton && (
          <button
            onClick={scrollToBottom}
            className={cn(
              'absolute bottom-4 right-4 p-2 rounded-full shadow-lg transition-all',
              'bg-neon-purple text-white hover:bg-neon-purple/90',
              'flex items-center gap-1'
            )}
            title="Scroll to bottom"
          >
            <ArrowDownIcon className="h-4 w-4" />
            <ChevronDownIcon className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}

export { GenerationLogs };
export type { LogEntry, LogType };
