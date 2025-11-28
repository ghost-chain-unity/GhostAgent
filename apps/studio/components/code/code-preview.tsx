import * as React from 'react';
import {
  CheckIcon,
  DocumentDuplicateIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from '@heroicons/react/24/outline';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

interface CodePreviewProps {
  className?: string;
  code: string;
  language?: string;
  showLineNumbers?: boolean;
  maxCollapsedLines?: number;
  variant?: 'default' | 'brutal' | 'glass';
  fileName?: string;
}

interface Token {
  type: string;
  text: string;
}

const containerVariants = cva(
  'relative overflow-hidden transition-all',
  {
    variants: {
      variant: {
        default: 'rounded-xl border border-border bg-card/50 backdrop-blur-sm shadow-sm',
        brutal: 'brutal-border bg-white dark:bg-brutal-black shadow-brutal hover:shadow-brutal-hover brutal-transition',
        glass: 'rounded-xl glass-card border border-neon-purple/20',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const headerVariants = cva(
  'flex items-center justify-between px-4 py-2 border-b',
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

const LANGUAGE_LABELS: Record<string, string> = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  jsx: 'JSX',
  tsx: 'TSX',
  python: 'Python',
  rust: 'Rust',
  go: 'Go',
  java: 'Java',
  cpp: 'C++',
  c: 'C',
  csharp: 'C#',
  ruby: 'Ruby',
  php: 'PHP',
  swift: 'Swift',
  kotlin: 'Kotlin',
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  json: 'JSON',
  yaml: 'YAML',
  markdown: 'Markdown',
  sql: 'SQL',
  bash: 'Bash',
  shell: 'Shell',
  dockerfile: 'Dockerfile',
  graphql: 'GraphQL',
};

const TOKEN_COLORS: Record<string, { light: string; dark: string }> = {
  keyword: { light: '#7C3AED', dark: '#A855F7' },
  string: { light: '#22C55E', dark: '#4ADE80' },
  number: { light: '#F97316', dark: '#FB923C' },
  comment: { light: '#6B7280', dark: '#9CA3AF' },
  function: { light: '#0891B2', dark: '#22D3EE' },
  operator: { light: '#DB2777', dark: '#EC4899' },
  punctuation: { light: '#6B7280', dark: '#9CA3AF' },
  className: { light: '#2563EB', dark: '#60A5FA' },
  property: { light: '#0891B2', dark: '#22D3EE' },
  tag: { light: '#DB2777', dark: '#EC4899' },
  attribute: { light: '#7C3AED', dark: '#A855F7' },
};

function tokenize(code: string, language: string): Token[][] {
  const lines = code.split('\n');
  
  const patterns: Record<string, RegExp> = {
    comment: /^(\/\/.*|\/\*[\s\S]*?\*\/|#.*|<!--[\s\S]*?-->)/,
    string: /^(['"`])(?:(?!\1|\\).|\\.)*\1/,
    number: /^-?\d+\.?\d*(?:[eE][+-]?\d+)?/,
    keyword: /^(import|export|from|function|const|let|var|return|if|else|for|while|class|interface|type|async|await|default|new|extends|implements|try|catch|finally|throw|switch|case|break|continue|do|in|of|public|private|protected|static|readonly|abstract|enum|namespace|module|declare|as|is|typeof|instanceof|void|null|undefined|true|false|this|super|yield|delete|with|debugger|def|self|lambda|pass|raise|except|elif|finally|None|True|False|and|or|not|fn|let|mut|pub|use|mod|crate|impl|trait|struct|where|match|loop|move|ref|dyn|unsafe|extern|async|macro_rules|func|go|package|defer|chan|select|fallthrough|range|map|interface|make)\b/,
    className: /^[A-Z][a-zA-Z0-9_]*/,
    function: /^[a-zA-Z_$][a-zA-Z0-9_$]*(?=\s*\()/,
    property: /^\.([a-zA-Z_$][a-zA-Z0-9_$]*)/,
    tag: /^<\/?[a-zA-Z][a-zA-Z0-9-]*/,
    attribute: /^[a-zA-Z_][a-zA-Z0-9_-]*(?=\s*=)/,
    operator: /^(=>|->|\.{3}|&&|\|\||[+\-*/%=<>!&|^~?:]+)/,
    punctuation: /^[{}[\]();,.:]/,
    whitespace: /^\s+/,
    identifier: /^[a-zA-Z_$][a-zA-Z0-9_$]*/,
  };

  return lines.map((line) => {
    const tokens: Token[] = [];
    let remaining = line;

    while (remaining.length > 0) {
      let matched = false;

      for (const [type, pattern] of Object.entries(patterns)) {
        const match = remaining.match(pattern);
        if (match) {
          tokens.push({ type, text: match[0] });
          remaining = remaining.slice(match[0].length);
          matched = true;
          break;
        }
      }

      if (!matched) {
        tokens.push({ type: 'text', text: remaining.charAt(0) });
        remaining = remaining.slice(1);
      }
    }

    return tokens;
  });
}

function CodePreview({
  className,
  code,
  language = 'javascript',
  showLineNumbers = true,
  maxCollapsedLines = 15,
  variant = 'default',
  fileName,
}: CodePreviewProps): JSX.Element {
  const [copied, setCopied] = React.useState(false);
  const [isExpanded, setIsExpanded] = React.useState(false);

  const lines = code.split('\n');
  const isCollapsible = lines.length > maxCollapsedLines;
  const displayLines = isCollapsible && !isExpanded 
    ? lines.slice(0, maxCollapsedLines) 
    : lines;
  
  const tokenizedLines = React.useMemo(
    () => tokenize(displayLines.join('\n'), language),
    [displayLines, language]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const languageLabel = LANGUAGE_LABELS[language.toLowerCase()] || language.toUpperCase();

  return (
    <div className={cn(containerVariants({ variant }), className)}>
      <div className={headerVariants({ variant })}>
        <div className="flex items-center gap-3">
          <span className={cn(
            'text-xs font-mono font-semibold uppercase tracking-wider',
            variant === 'brutal' ? 'text-brutal-black' : 'text-muted-foreground'
          )}>
            {languageLabel}
          </span>
          {fileName && (
            <>
              <span className={cn(
                'text-xs',
                variant === 'brutal' ? 'text-brutal-black/50' : 'text-muted-foreground/50'
              )}>
                •
              </span>
              <span className={cn(
                'text-xs font-mono',
                variant === 'brutal' ? 'text-brutal-black/70' : 'text-muted-foreground'
              )}>
                {fileName}
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isCollapsible && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className={cn(
                'flex items-center gap-1 rounded px-2 py-1 text-xs font-medium transition-colors',
                variant === 'brutal'
                  ? 'hover:bg-brutal-black/10 text-brutal-black'
                  : 'hover:bg-muted text-muted-foreground hover:text-foreground'
              )}
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? (
                <>
                  <ChevronUpIcon className="h-3 w-3" />
                  <span>Collapse</span>
                </>
              ) : (
                <>
                  <ChevronDownIcon className="h-3 w-3" />
                  <span>{lines.length - maxCollapsedLines} more lines</span>
                </>
              )}
            </button>
          )}
          <button
            onClick={handleCopy}
            className={cn(
              'rounded p-1.5 transition-colors',
              variant === 'brutal'
                ? 'hover:bg-brutal-black/10'
                : 'hover:bg-muted'
            )}
            title="Copy code"
          >
            {copied ? (
              <CheckIcon className="h-4 w-4 text-brutal-success" />
            ) : (
              <DocumentDuplicateIcon className={cn(
                'h-4 w-4',
                variant === 'brutal' ? 'text-brutal-black' : 'text-muted-foreground'
              )} />
            )}
          </button>
        </div>
      </div>

      <div className="relative">
        <pre className={cn(
          'overflow-x-auto p-4 text-sm font-mono',
          variant === 'brutal' ? 'bg-brutal-black text-brutal-white' : 'text-foreground'
        )}>
          <code>
            {tokenizedLines.map((lineTokens, lineIndex) => (
              <div key={lineIndex} className="flex min-h-[1.5rem]">
                {showLineNumbers && (
                  <span className={cn(
                    'inline-block w-8 flex-shrink-0 select-none text-right pr-4',
                    variant === 'brutal' ? 'text-brutal-white/40' : 'text-muted-foreground/60'
                  )}>
                    {lineIndex + 1}
                  </span>
                )}
                <span className="flex-1">
                  {lineTokens.map((token, tokenIndex) => {
                    const colorConfig = TOKEN_COLORS[token.type as keyof typeof TOKEN_COLORS];
                    if (colorConfig) {
                      return (
                        <span
                          key={tokenIndex}
                          className="token"
                          style={{
                            color: variant === 'brutal' ? colorConfig.dark : undefined,
                          }}
                          data-token-type={token.type}
                        >
                          <span className="dark:hidden" style={{ color: colorConfig.light }}>
                            {token.text}
                          </span>
                          <span className="hidden dark:inline" style={{ color: colorConfig.dark }}>
                            {token.text}
                          </span>
                        </span>
                      );
                    }
                    return <span key={tokenIndex}>{token.text}</span>;
                  })}
                </span>
              </div>
            ))}
          </code>
        </pre>

        {isCollapsible && !isExpanded && (
          <div className={cn(
            'absolute bottom-0 left-0 right-0 h-16 pointer-events-none',
            variant === 'brutal'
              ? 'bg-gradient-to-t from-brutal-black to-transparent'
              : 'bg-gradient-to-t from-card to-transparent'
          )} />
        )}
      </div>

      {isCollapsible && !isExpanded && (
        <button
          onClick={() => setIsExpanded(true)}
          className={cn(
            'w-full py-2 text-xs font-medium transition-colors border-t',
            variant === 'brutal'
              ? 'border-brutal-black bg-brutal-yellow text-brutal-black hover:bg-brutal-lime'
              : 'border-border bg-muted/30 text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
        >
          Show all {lines.length} lines
        </button>
      )}
    </div>
  );
}

export { CodePreview };
export type { CodePreviewProps };
