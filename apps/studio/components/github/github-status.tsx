import * as React from 'react';
import {
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  ArrowRightOnRectangleIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { GithubIcon } from '../icons/github-icon';

export type ConnectionStatus = 'connected' | 'disconnected' | 'error' | 'pending';
export type InstallationStatus = 'active' | 'suspended' | 'not_installed';

export interface GitHubUser {
  id: number;
  login: string;
  avatarUrl?: string;
  name?: string;
  type: 'User' | 'Bot' | 'Organization';
}

export interface GitHubInstallation {
  id: number;
  status: InstallationStatus;
  repositoryCount?: number;
  repositorySelection: 'all' | 'selected';
}

interface GitHubStatusProps {
  connectionStatus: ConnectionStatus;
  user?: GitHubUser | null;
  installation?: GitHubInstallation | null;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onRefresh?: () => void;
  isLoading?: boolean;
  className?: string;
}

const statusConfig: Record<ConnectionStatus, {
  icon: React.ReactNode;
  label: string;
  color: string;
  bgColor: string;
}> = {
  connected: {
    icon: <CheckCircleIcon className="h-5 w-5" />,
    label: 'Connected',
    color: 'text-brutal-success',
    bgColor: 'bg-brutal-success/10',
  },
  disconnected: {
    icon: <XCircleIcon className="h-5 w-5" />,
    label: 'Disconnected',
    color: 'text-muted-foreground',
    bgColor: 'bg-muted/50',
  },
  error: {
    icon: <ExclamationTriangleIcon className="h-5 w-5" />,
    label: 'Error',
    color: 'text-brutal-error',
    bgColor: 'bg-brutal-error/10',
  },
  pending: {
    icon: <ArrowPathIcon className="h-5 w-5 animate-spin" />,
    label: 'Connecting...',
    color: 'text-neon-purple',
    bgColor: 'bg-neon-purple/10',
  },
};

const installationStatusConfig: Record<InstallationStatus, {
  label: string;
  variant: 'brutal-success' | 'brutal-error' | 'outline';
}> = {
  active: {
    label: 'Active',
    variant: 'brutal-success',
  },
  suspended: {
    label: 'Suspended',
    variant: 'brutal-error',
  },
  not_installed: {
    label: 'Not Installed',
    variant: 'outline',
  },
};

export function GitHubStatus({
  connectionStatus,
  user,
  installation,
  onConnect,
  onDisconnect,
  onRefresh,
  isLoading = false,
  className,
}: GitHubStatusProps): JSX.Element {
  const status = statusConfig[connectionStatus];
  const installStatus = installation
    ? installationStatusConfig[installation.status]
    : installationStatusConfig.not_installed;

  return (
    <Card variant="brutal" className={cn('p-4', className)}>
      <div className="flex items-start gap-4">
        <div
          className={cn(
            'flex items-center justify-center h-12 w-12 rounded-full',
            status.bgColor
          )}
        >
          <GithubIcon className={cn('h-6 w-6', status.color)} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-heading font-bold text-base">GitHub</h3>
            <Badge
              variant={
                connectionStatus === 'connected'
                  ? 'brutal-success'
                  : connectionStatus === 'error'
                  ? 'brutal-error'
                  : 'outline'
              }
              size="sm"
              className="gap-1"
            >
              <span className={cn('flex items-center', status.color)}>
                {status.icon}
              </span>
              {status.label}
            </Badge>
          </div>

          {connectionStatus === 'connected' && user && (
            <div className="flex items-center gap-3 mt-3">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.login}
                  className="h-10 w-10 rounded-full border-2 border-brutal-black"
                />
              ) : (
                <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center border-2 border-brutal-black">
                  <span className="text-sm font-bold uppercase">
                    {user.login.charAt(0)}
                  </span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">
                  {user.name || user.login}
                </p>
                <p className="text-xs text-muted-foreground">@{user.login}</p>
              </div>
            </div>
          )}

          {connectionStatus === 'connected' && installation && (
            <div className="flex items-center gap-3 mt-3 pt-3 border-t-2 border-dashed border-muted">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold uppercase tracking-wider">
                    Installation
                  </span>
                  <Badge variant={installStatus.variant} size="sm">
                    {installStatus.label}
                  </Badge>
                </div>
                {installation.repositoryCount !== undefined && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {installation.repositorySelection === 'all'
                      ? 'Access to all repositories'
                      : `Access to ${installation.repositoryCount} ${
                          installation.repositoryCount === 1
                            ? 'repository'
                            : 'repositories'
                        }`}
                  </p>
                )}
              </div>
            </div>
          )}

          {connectionStatus === 'disconnected' && (
            <p className="text-sm text-muted-foreground mt-2">
              Connect your GitHub account to sync repositories and manage code.
            </p>
          )}

          {connectionStatus === 'error' && (
            <p className="text-sm text-brutal-error mt-2">
              Failed to connect to GitHub. Please try again.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && connectionStatus === 'connected' && (
            <Button
              variant="brutal-outline"
              size="icon-sm"
              onClick={onRefresh}
              disabled={isLoading}
              title="Refresh connection"
            >
              <ArrowPathIcon
                className={cn('h-4 w-4', isLoading && 'animate-spin')}
              />
            </Button>
          )}
          {connectionStatus === 'connected' ? (
            onDisconnect && (
              <Button
                variant="brutal-outline"
                size="sm"
                onClick={onDisconnect}
                disabled={isLoading}
                className="gap-2"
              >
                <ArrowRightOnRectangleIcon className="h-4 w-4" />
                Disconnect
              </Button>
            )
          ) : (
            onConnect && (
              <Button
                variant="brutal"
                size="sm"
                onClick={onConnect}
                disabled={isLoading || connectionStatus === 'pending'}
                className="gap-2"
              >
                <GithubIcon className="h-4 w-4" />
                {connectionStatus === 'pending' ? 'Connecting...' : 'Connect'}
              </Button>
            )
          )}
        </div>
      </div>
    </Card>
  );
}

GitHubStatus.displayName = 'GitHubStatus';
