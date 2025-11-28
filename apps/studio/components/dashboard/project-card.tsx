import * as React from 'react';
import { cva } from 'class-variance-authority';
import {
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  RocketLaunchIcon,
  CodeBracketIcon,
} from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

export type ProjectStatus = 'active' | 'generating' | 'failed' | 'completed' | 'archived';
export type ProjectLanguage = 'typescript' | 'javascript' | 'python' | 'go' | 'rust';

export interface Project {
  id: string;
  name: string;
  description: string;
  language: ProjectLanguage;
  status: ProjectStatus;
  createdAt: Date;
  updatedAt?: Date;
}

interface ProjectCardProps {
  project: Project;
  onView?: (project: Project) => void;
  onEdit?: (project: Project) => void;
  onDelete?: (project: Project) => void;
  onDeploy?: (project: Project) => void;
  className?: string;
}

const statusVariants = cva(
  'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold uppercase tracking-wider',
  {
    variants: {
      status: {
        active:
          'bg-brutal-success/20 text-brutal-success border-2 border-brutal-success rounded-none',
        generating:
          'bg-neon-purple/20 text-neon-purple border-2 border-neon-purple rounded-none animate-pulse',
        failed:
          'bg-brutal-error/20 text-brutal-error border-2 border-brutal-error rounded-none',
        completed:
          'bg-neon-cyan/20 text-neon-cyan border-2 border-neon-cyan rounded-none',
        archived:
          'bg-muted text-muted-foreground border-2 border-muted-foreground rounded-none',
      },
    },
    defaultVariants: {
      status: 'active',
    },
  }
);

const languageConfig: Record<ProjectLanguage, { label: string; color: string; icon: string }> = {
  typescript: { label: 'TypeScript', color: 'bg-blue-500', icon: 'TS' },
  javascript: { label: 'JavaScript', color: 'bg-yellow-500', icon: 'JS' },
  python: { label: 'Python', color: 'bg-green-500', icon: 'PY' },
  go: { label: 'Go', color: 'bg-cyan-500', icon: 'GO' },
  rust: { label: 'Rust', color: 'bg-orange-500', icon: 'RS' },
};

const statusLabels: Record<ProjectStatus, string> = {
  active: 'Active',
  generating: 'Generating',
  failed: 'Failed',
  completed: 'Completed',
  archived: 'Archived',
};

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function ProjectCard({
  project,
  onView,
  onEdit,
  onDelete,
  onDeploy,
  className,
}: ProjectCardProps): JSX.Element {
  const langConfig = languageConfig[project.language];

  return (
    <Card
      variant="brutal"
      className={cn(
        'group relative overflow-hidden transition-all duration-300',
        'hover:shadow-brutal-lg hover:-translate-x-1 hover:-translate-y-1',
        'dark:bg-brutal-black dark:text-brutal-white dark:border-white',
        className
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-neon-purple/5 via-transparent to-neon-cyan/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      
      <CardHeader className="relative pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg font-heading font-black truncate group-hover:text-neon-purple dark:group-hover:text-neon-cyan transition-colors">
              {project.name}
            </CardTitle>
          </div>
          <div className={cn(statusVariants({ status: project.status }))}>
            <span className="relative flex h-2 w-2">
              {project.status === 'generating' && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75" />
              )}
              <span className="relative inline-flex rounded-full h-2 w-2 bg-current" />
            </span>
            {statusLabels[project.status]}
          </div>
        </div>
        <CardDescription className="line-clamp-2 mt-1">
          {project.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="relative space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge
              variant="brutal"
              className={cn(
                'flex items-center gap-1.5',
                langConfig.color,
                'text-white border-brutal-black'
              )}
            >
              <CodeBracketIcon className="h-3 w-3" />
              {langConfig.label}
            </Badge>
          </div>
          <span className="text-xs text-muted-foreground font-mono">
            {formatDate(project.createdAt)}
          </span>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t-2 border-brutal-black dark:border-white">
          <Button
            variant="brutal-outline"
            size="sm"
            className="flex-1 text-xs"
            onClick={() => onView?.(project)}
          >
            <EyeIcon className="h-3.5 w-3.5" />
            View
          </Button>
          <Button
            variant="brutal-outline"
            size="sm"
            className="flex-1 text-xs"
            onClick={() => onEdit?.(project)}
          >
            <PencilSquareIcon className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            variant="brutal"
            size="sm"
            className="flex-1 text-xs bg-neon-purple text-white border-brutal-black hover:bg-neon-purple/90"
            onClick={() => onDeploy?.(project)}
            disabled={project.status === 'generating' || project.status === 'failed'}
          >
            <RocketLaunchIcon className="h-3.5 w-3.5" />
            Deploy
          </Button>
          <Button
            variant="brutal-outline"
            size="icon-sm"
            className="text-brutal-error hover:bg-brutal-error hover:text-white hover:border-brutal-error"
            onClick={() => onDelete?.(project)}
          >
            <TrashIcon className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>

      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-neon-purple via-neon-blue to-neon-cyan opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
    </Card>
  );
}

ProjectCard.displayName = 'ProjectCard';
