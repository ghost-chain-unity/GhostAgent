import * as React from 'react';
import {
  FolderIcon,
  FolderOpenIcon,
  DocumentIcon,
  ChevronRightIcon,
  ChevronDownIcon,
} from '@heroicons/react/24/outline';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

interface FileNode {
  name: string;
  type: 'file' | 'folder';
  path: string;
  children?: FileNode[];
}

interface FileTreeProps {
  className?: string;
  files: FileNode[];
  onFileSelect?: (file: FileNode) => void;
  selectedPath?: string;
  variant?: 'default' | 'brutal' | 'glass';
  defaultExpanded?: boolean;
}

interface FileTreeItemProps {
  node: FileNode;
  depth: number;
  onFileSelect?: (file: FileNode) => void;
  selectedPath?: string;
  variant: 'default' | 'brutal' | 'glass';
  defaultExpanded: boolean;
}

const containerVariants = cva(
  'overflow-hidden transition-all',
  {
    variants: {
      variant: {
        default: 'rounded-xl border border-border bg-card/50 backdrop-blur-sm',
        brutal: 'brutal-border bg-white dark:bg-brutal-black shadow-brutal',
        glass: 'rounded-xl glass-card border border-neon-purple/20',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const FILE_ICONS: Record<string, { icon: string; color: string }> = {
  ts: { icon: 'TS', color: '#3178C6' },
  tsx: { icon: 'TSX', color: '#3178C6' },
  js: { icon: 'JS', color: '#F7DF1E' },
  jsx: { icon: 'JSX', color: '#61DAFB' },
  py: { icon: 'PY', color: '#3776AB' },
  rs: { icon: 'RS', color: '#DEA584' },
  go: { icon: 'GO', color: '#00ADD8' },
  java: { icon: 'JV', color: '#ED8B00' },
  cpp: { icon: 'C++', color: '#00599C' },
  c: { icon: 'C', color: '#A8B9CC' },
  cs: { icon: 'C#', color: '#239120' },
  rb: { icon: 'RB', color: '#CC342D' },
  php: { icon: 'PHP', color: '#777BB4' },
  swift: { icon: 'SW', color: '#FA7343' },
  kt: { icon: 'KT', color: '#7F52FF' },
  html: { icon: 'HTML', color: '#E34F26' },
  css: { icon: 'CSS', color: '#1572B6' },
  scss: { icon: 'SCSS', color: '#CC6699' },
  json: { icon: 'JSON', color: '#000000' },
  yaml: { icon: 'YML', color: '#CB171E' },
  yml: { icon: 'YML', color: '#CB171E' },
  md: { icon: 'MD', color: '#083FA1' },
  sql: { icon: 'SQL', color: '#336791' },
  sh: { icon: 'SH', color: '#4EAA25' },
  bash: { icon: 'SH', color: '#4EAA25' },
  dockerfile: { icon: 'DKR', color: '#2496ED' },
  graphql: { icon: 'GQL', color: '#E10098' },
  vue: { icon: 'VUE', color: '#4FC08D' },
  svelte: { icon: 'SVL', color: '#FF3E00' },
  prisma: { icon: 'PRS', color: '#2D3748' },
  env: { icon: 'ENV', color: '#ECD53F' },
  gitignore: { icon: 'GIT', color: '#F05032' },
  lock: { icon: 'LCK', color: '#6B7280' },
  toml: { icon: 'TOML', color: '#9C4121' },
};

function getFileExtension(filename: string): string {
  if (filename.startsWith('.')) {
    return filename.slice(1).toLowerCase();
  }
  const parts = filename.split('.');
  return parts.length > 1 ? parts.pop()?.toLowerCase() || '' : '';
}

function getFileIconConfig(filename: string): { icon: string; color: string } | null {
  const ext = getFileExtension(filename);
  const lowerFilename = filename.toLowerCase();
  
  if (lowerFilename === 'dockerfile') {
    return FILE_ICONS.dockerfile;
  }
  if (lowerFilename === '.gitignore') {
    return FILE_ICONS.gitignore;
  }
  if (lowerFilename === '.env' || lowerFilename.startsWith('.env.')) {
    return FILE_ICONS.env;
  }
  if (lowerFilename.includes('lock')) {
    return FILE_ICONS.lock;
  }
  
  return FILE_ICONS[ext] || null;
}

function FileIcon({ filename, className }: { filename: string; className?: string }): JSX.Element {
  const config = getFileIconConfig(filename);
  
  if (config) {
    return (
      <span
        className={cn(
          'inline-flex items-center justify-center w-5 h-5 text-[8px] font-bold font-mono rounded',
          className
        )}
        style={{ 
          backgroundColor: `${config.color}20`,
          color: config.color,
        }}
      >
        {config.icon}
      </span>
    );
  }
  
  return <DocumentIcon className={cn('h-5 w-5 text-muted-foreground', className)} />;
}

function FileTreeItem({
  node,
  depth,
  onFileSelect,
  selectedPath,
  variant,
  defaultExpanded,
}: FileTreeItemProps): JSX.Element {
  const [isOpen, setIsOpen] = React.useState(defaultExpanded);
  const isSelected = selectedPath === node.path;
  const isFolder = node.type === 'folder';

  const handleClick = () => {
    if (isFolder) {
      setIsOpen(!isOpen);
    } else {
      onFileSelect?.(node);
    }
  };

  const itemClasses = cn(
    'flex items-center gap-2 py-1.5 px-2 cursor-pointer transition-colors text-sm',
    {
      'hover:bg-muted/50': variant === 'default' && !isSelected,
      'hover:bg-brutal-yellow/20': variant === 'brutal' && !isSelected,
      'hover:bg-neon-purple/10': variant === 'glass' && !isSelected,
      'bg-primary/10 text-primary': variant === 'default' && isSelected,
      'bg-brutal-yellow text-brutal-black font-bold': variant === 'brutal' && isSelected,
      'bg-neon-purple/20 text-neon-purple': variant === 'glass' && isSelected,
    }
  );

  return (
    <div>
      <div
        className={itemClasses}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={handleClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            handleClick();
          }
        }}
      >
        {isFolder && (
          <span className="flex-shrink-0">
            {isOpen ? (
              <ChevronDownIcon className="h-3 w-3 text-muted-foreground" />
            ) : (
              <ChevronRightIcon className="h-3 w-3 text-muted-foreground" />
            )}
          </span>
        )}
        
        {!isFolder && <span className="w-3" />}
        
        {isFolder ? (
          isOpen ? (
            <FolderOpenIcon className={cn(
              'h-5 w-5 flex-shrink-0',
              variant === 'brutal' ? 'text-brutal-orange' : 'text-neon-yellow'
            )} />
          ) : (
            <FolderIcon className={cn(
              'h-5 w-5 flex-shrink-0',
              variant === 'brutal' ? 'text-brutal-orange' : 'text-neon-yellow'
            )} />
          )
        ) : (
          <FileIcon filename={node.name} className="flex-shrink-0" />
        )}
        
        <span className={cn(
          'truncate font-mono text-sm',
          isFolder && 'font-medium'
        )}>
          {node.name}
        </span>
      </div>

      {isFolder && isOpen && node.children && (
        <div>
          {node.children.map((child, index) => (
            <FileTreeItem
              key={`${child.path}-${index}`}
              node={child}
              depth={depth + 1}
              onFileSelect={onFileSelect}
              selectedPath={selectedPath}
              variant={variant}
              defaultExpanded={defaultExpanded}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FileTree({
  className,
  files,
  onFileSelect,
  selectedPath,
  variant = 'default',
  defaultExpanded = false,
}: FileTreeProps): JSX.Element {
  return (
    <div className={cn(containerVariants({ variant }), className)}>
      <div className={cn(
        'px-4 py-2 border-b font-semibold text-sm',
        {
          'border-border bg-muted/30': variant === 'default',
          'border-brutal-black bg-brutal-yellow text-brutal-black': variant === 'brutal',
          'border-neon-purple/20 bg-neon-purple/5': variant === 'glass',
        }
      )}>
        Files
      </div>
      <div className="py-2 max-h-[400px] overflow-y-auto">
        {files.map((file, index) => (
          <FileTreeItem
            key={`${file.path}-${index}`}
            node={file}
            depth={0}
            onFileSelect={onFileSelect}
            selectedPath={selectedPath}
            variant={variant}
            defaultExpanded={defaultExpanded}
          />
        ))}
      </div>
    </div>
  );
}

export { FileTree, FileIcon };
export type { FileTreeProps, FileNode };
