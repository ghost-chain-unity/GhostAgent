import * as React from 'react';
import { CheckIcon, DocumentDuplicateIcon } from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
interface CodeBlockProps {
  className?: string;
  code?: string;
  language?: string;
  showLineNumbers?: boolean;
  [key: string]: any;
}

const CodeBlock = React.forwardRef<HTMLDivElement, CodeBlockProps>(function CodeBlockImpl(
  { className, code, language = 'javascript', showLineNumbers = true, ...props }: CodeBlockProps,
  ref: React.ForwardedRef<HTMLDivElement>
) {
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
              // Tokenize and highlight line
              const tokens = [];
              let remaining = line;
              const keywords = /^(import|export|from|function|const|let|var|return|if|else|for|while|class|interface|type|async|await|default|new|extends|implements)\b/;
              const stringMatch = /^(['"`])(.*?)\1/;
              const numberMatch = /^\d+/;
              const symbolMatch = /^[{}[\]();:]/;
              const dotClassMatch = /^\.([a-zA-Z_$][a-zA-Z0-9_$]*)/;
              
              while (remaining.length > 0) {
                if (remaining.match(/^\s+/)) {
                  const match = remaining.match(/^\s+/);
                  tokens.push({ type: 'whitespace', text: match[0] });
                  remaining = remaining.slice(match[0].length);
                } else if (remaining.match(stringMatch)) {
                  const match = remaining.match(stringMatch);
                  tokens.push({ type: 'string', text: match[0] });
                  remaining = remaining.slice(match[0].length);
                } else if (remaining.match(numberMatch)) {
                  const match = remaining.match(numberMatch);
                  tokens.push({ type: 'number', text: match[0] });
                  remaining = remaining.slice(match[0].length);
                } else if (remaining.match(keywords)) {
                  const match = remaining.match(keywords);
                  tokens.push({ type: 'keyword', text: match[0] });
                  remaining = remaining.slice(match[0].length);
                } else if (remaining.match(dotClassMatch)) {
                  const match = remaining.match(dotClassMatch);
                  tokens.push({ type: 'dotclass', text: match[0] });
                  remaining = remaining.slice(match[0].length);
                } else if (remaining.match(/^[a-zA-Z_$][a-zA-Z0-9_$]*(?=\()/)) {
                  const match = remaining.match(/^[a-zA-Z_$][a-zA-Z0-9_$]*(?=\()/);
                  tokens.push({ type: 'function', text: match[0] });
                  remaining = remaining.slice(match[0].length);
                } else if (remaining.match(symbolMatch)) {
                  const match = remaining.match(symbolMatch);
                  tokens.push({ type: 'symbol', text: match[0] });
                  remaining = remaining.slice(match[0].length);
                } else if (remaining.match(/^;/)) {
                  tokens.push({ type: 'semicolon', text: ';' });
                  remaining = remaining.slice(1);
                } else {
                  const match = remaining.match(/^[^{}[\]();:\s"'`\d]/);
                  if (match) {
                    tokens.push({ type: 'text', text: match[0] });
                    remaining = remaining.slice(1);
                  } else {
                    tokens.push({ type: 'text', text: remaining.charAt(0) });
                    remaining = remaining.slice(1);
                  }
                }
              }
              
              const colors = {
                keyword: '#0891B2',
                string: '#22C55E',
                number: '#FACC15',
                symbol: '#F97316',
                semicolon: '#7C3AED',
                dotclass: '#DB2777',
                function: '#0891B2',
              };
              
              return (
                <div key={i} className="flex">
                  {showLineNumbers && (
                    <span className="inline-block w-7 flex-shrink-0 select-none text-right text-muted-foreground pr-2">
                      {i + 1}
                    </span>
                  )}
                  <span className="flex-1">
                    {tokens.map((token, j) => 
                      colors[token.type] ? (
                        <span key={j} style={{ color: colors[token.type], fontWeight: token.type === 'keyword' || token.type === 'function' ? 500 : 'normal' }}>
                          {token.text}
                        </span>
                      ) : (
                        <span key={j}>{token.text}</span>
                      )
                    )}
                  </span>
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    );
});
CodeBlock.displayName = 'CodeBlock';

export { CodeBlock };
