import * as React from 'react';
import { CheckIcon, DocumentDuplicateIcon } from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';

const CodeBlock = React.forwardRef(
  ({ className, code, language = 'javascript', showLineNumbers = true, ...props }, ref) => {
    const [copied, setCopied] = React.useState(false);

    const handleCopy = () => {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    const lines = code.split('\n');

    return (
      <div
        ref={ref}
        className={cn(
          'relative overflow-hidden rounded-lg border border-muted bg-muted/30 backdrop-blur-sm',
          className
        )}
        {...props}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-muted bg-muted/50 px-4 py-2">
          <span className="text-xs font-mono text-muted-foreground uppercase">{language}</span>
          <button
            onClick={handleCopy}
            className="rounded p-1 hover:bg-muted transition-colors"
            title="Copy code"
          >
            {copied ? (
              <CheckIcon className="h-4 w-4 text-brutal-success" />
            ) : (
              <DocumentDuplicateIcon className="h-4 w-4 text-muted-foreground" />
            )}
          </button>
        </div>

        {/* Code */}
        <pre className="overflow-x-auto p-4 text-sm font-mono text-foreground">
          <code>
            {lines.map((line, i) => {
              // Simple syntax highlighting for common keywords
              const highlightedLine = line
                .replace(/\b(import|export|from|function|const|let|var|return|if|else|for|while|class|interface|type|async|await|default)\b/g, '<span class="text-neon-cyan">$1</span>')
                .replace(/(['"])(.*?)(['"])/g, '<span class="text-brutal-success">$1$2$3</span>')
                .replace(/\b\d+\b/g, '<span class="text-neon-yellow">$&</span>');
              
              return (
                <div key={i} className="flex items-start">
                  {showLineNumbers && (
                    <span className="mr-4 inline-block w-8 select-none text-right text-muted-foreground">
                      {i + 1}
                    </span>
                  )}
                  <span dangerouslySetInnerHTML={{ __html: highlightedLine }} />
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    );
  }
);
CodeBlock.displayName = 'CodeBlock';

export { CodeBlock };
