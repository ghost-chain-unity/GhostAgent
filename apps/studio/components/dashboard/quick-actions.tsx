import * as React from 'react';
import {
  PlusIcon,
  RectangleStackIcon,
  BookOpenIcon,
  Cog6ToothIcon,
} from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';

export interface QuickAction {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary';
}

interface QuickActionsProps {
  onCreateProject?: () => void;
  onBrowseTemplates?: () => void;
  onViewDocumentation?: () => void;
  onGitHubSettings?: () => void;
  className?: string;
}

const defaultActions: QuickAction[] = [
  {
    id: 'create-project',
    label: 'New Project',
    description: 'Start a new AI-generated project',
    icon: <PlusIcon className="h-6 w-6" />,
    variant: 'primary',
  },
  {
    id: 'browse-templates',
    label: 'Browse Templates',
    description: 'Explore project templates',
    icon: <RectangleStackIcon className="h-6 w-6" />,
    variant: 'secondary',
  },
  {
    id: 'documentation',
    label: 'Documentation',
    description: 'Read the docs and guides',
    icon: <BookOpenIcon className="h-6 w-6" />,
    variant: 'secondary',
  },
  {
    id: 'github-settings',
    label: 'GitHub Settings',
    description: 'Manage your GitHub integration',
    icon: <Cog6ToothIcon className="h-6 w-6" />,
    variant: 'secondary',
  },
];

export function QuickActions({
  onCreateProject,
  onBrowseTemplates,
  onViewDocumentation,
  onGitHubSettings,
  className,
}: QuickActionsProps): JSX.Element {
  const handleAction = (actionId: string) => {
    switch (actionId) {
      case 'create-project':
        onCreateProject?.();
        break;
      case 'browse-templates':
        onBrowseTemplates?.();
        break;
      case 'documentation':
        onViewDocumentation?.();
        break;
      case 'github-settings':
        onGitHubSettings?.();
        break;
    }
  };

  return (
    <div className={cn('space-y-4', className)}>
      <h2 className="text-xl font-heading font-bold text-foreground">
        Quick Actions
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {defaultActions.map((action) => (
          <Card
            key={action.id}
            variant="brutal"
            className={cn(
              'group cursor-pointer transition-all duration-200',
              action.variant === 'primary'
                ? 'bg-neon-purple text-white border-brutal-black hover:bg-neon-purple/90'
                : 'bg-white dark:bg-brutal-black hover:bg-muted'
            )}
            onClick={() => handleAction(action.id)}
          >
            <CardContent className="p-4 flex flex-col items-center text-center gap-3">
              <div
                className={cn(
                  'p-3 rounded-none border-2',
                  action.variant === 'primary'
                    ? 'bg-white/20 border-white/30'
                    : 'bg-neon-purple/10 border-neon-purple/30 group-hover:bg-neon-purple/20'
                )}
              >
                {action.icon}
              </div>
              <div>
                <h3 className="font-heading font-bold text-sm">
                  {action.label}
                </h3>
                <p
                  className={cn(
                    'text-xs mt-1',
                    action.variant === 'primary'
                      ? 'text-white/80'
                      : 'text-muted-foreground'
                  )}
                >
                  {action.description}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

QuickActions.displayName = 'QuickActions';
