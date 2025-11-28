import * as React from 'react';
import { UserCircleIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { QuickActions } from './quick-actions';
import { UsageStats, type UsageStatsData } from './usage-stats';
import { ProjectCard, type Project } from './project-card';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  plan: 'free' | 'pro' | 'enterprise';
  joinedAt: Date;
}

interface UserDashboardProps {
  user: User;
  recentProjects: Project[];
  usageStats: UsageStatsData;
  onCreateProject?: () => void;
  onBrowseTemplates?: () => void;
  onViewDocumentation?: () => void;
  onGitHubSettings?: () => void;
  onViewProject?: (project: Project) => void;
  onEditProject?: (project: Project) => void;
  onDeleteProject?: (project: Project) => void;
  onDeployProject?: (project: Project) => void;
  onViewAllProjects?: () => void;
  className?: string;
}

const planConfig: Record<
  User['plan'],
  { label: string; color: string; description: string }
> = {
  free: {
    label: 'Free',
    color: 'bg-muted text-muted-foreground border-muted-foreground',
    description: 'Basic features',
  },
  pro: {
    label: 'Pro',
    color: 'bg-neon-purple text-white border-neon-purple',
    description: 'Advanced features',
  },
  enterprise: {
    label: 'Enterprise',
    color: 'bg-neon-cyan text-brutal-black border-neon-cyan',
    description: 'Full access',
  },
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function WelcomeSection({
  user,
  className,
}: {
  user: User;
  className?: string;
}): JSX.Element {
  const plan = planConfig[user.plan];

  return (
    <Card variant="brutal" className={cn('overflow-hidden', className)}>
      <div className="absolute inset-0 bg-gradient-to-br from-neon-purple/10 via-transparent to-neon-cyan/10" />
      <CardContent className="relative p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="relative">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-16 w-16 rounded-none border-4 border-brutal-black object-cover"
              />
            ) : (
              <div className="h-16 w-16 rounded-none border-4 border-brutal-black bg-neon-purple/20 flex items-center justify-center">
                <UserCircleIcon className="h-10 w-10 text-neon-purple" />
              </div>
            )}
            <div className="absolute -bottom-1 -right-1">
              <SparklesIcon className="h-5 w-5 text-neon-cyan" />
            </div>
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-heading font-black">
                <span className="text-foreground">{getGreeting()}, </span>
                <span className="text-gradient">{user.name.split(' ')[0]}</span>
              </h1>
              <span
                className={cn(
                  'px-2 py-1 text-xs font-bold uppercase tracking-wider border-2 rounded-none',
                  plan.color
                )}
              >
                {plan.label}
              </span>
            </div>
            <p className="text-muted-foreground mt-1">
              Ready to build something amazing? Let's get started!
            </p>
          </div>

          <div className="hidden lg:block text-right">
            <p className="text-sm text-muted-foreground">
              Member since
            </p>
            <p className="font-mono text-sm font-medium">
              {new Intl.DateTimeFormat('en-US', {
                month: 'long',
                year: 'numeric',
              }).format(user.joinedAt)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RecentProjectsSection({
  projects,
  onViewProject,
  onEditProject,
  onDeleteProject,
  onDeployProject,
  onViewAllProjects,
  onCreateProject,
  className,
}: {
  projects: Project[];
  onViewProject?: (project: Project) => void;
  onEditProject?: (project: Project) => void;
  onDeleteProject?: (project: Project) => void;
  onDeployProject?: (project: Project) => void;
  onViewAllProjects?: () => void;
  onCreateProject?: () => void;
  className?: string;
}): JSX.Element {
  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-heading font-bold text-foreground">
          Recent Projects
        </h2>
        {projects.length > 0 && (
          <Button
            variant="brutal-outline"
            size="sm"
            onClick={onViewAllProjects}
          >
            View All
          </Button>
        )}
      </div>

      {projects.length === 0 ? (
        <Card variant="brutal" className="p-8">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="p-4 rounded-none bg-muted/50 border-4 border-dashed border-muted-foreground/30 mb-4">
              <SparklesIcon className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-heading font-bold text-foreground mb-2">
              No projects yet
            </h3>
            <p className="text-muted-foreground max-w-md mb-4">
              Create your first AI-powered project and watch the magic happen!
            </p>
            <Button
              variant="brutal"
              className="bg-neon-purple text-white border-brutal-black"
              onClick={onCreateProject}
            >
              Create Your First Project
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.slice(0, 6).map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onView={onViewProject}
              onEdit={onEditProject}
              onDelete={onDeleteProject}
              onDeploy={onDeployProject}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StatsSummary({
  stats,
  className,
}: {
  stats: UsageStatsData;
  className?: string;
}): JSX.Element {
  const successRateColor =
    stats.successRate >= 90
      ? 'text-brutal-success'
      : stats.successRate >= 70
      ? 'text-brutal-yellow'
      : 'text-brutal-error';

  return (
    <Card variant="brutal" className={className}>
      <CardContent className="p-4">
        <h3 className="text-sm font-heading font-bold text-muted-foreground uppercase tracking-wider mb-3">
          Quick Stats
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-2xl font-heading font-black text-foreground">
              {stats.totalGenerations}
            </p>
            <p className="text-xs text-muted-foreground">Total Generations</p>
          </div>
          <div>
            <p className={cn('text-2xl font-heading font-black', successRateColor)}>
              {stats.successRate}%
            </p>
            <p className="text-xs text-muted-foreground">Success Rate</p>
          </div>
          <div>
            <p className="text-2xl font-heading font-black text-foreground">
              {stats.quotaLimit - stats.quotaUsed}
            </p>
            <p className="text-xs text-muted-foreground">Remaining Quota</p>
          </div>
          <div>
            <p className="text-2xl font-heading font-black text-foreground">
              {stats.languageStats.length}
            </p>
            <p className="text-xs text-muted-foreground">Languages Used</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function UserDashboard({
  user,
  recentProjects,
  usageStats,
  onCreateProject,
  onBrowseTemplates,
  onViewDocumentation,
  onGitHubSettings,
  onViewProject,
  onEditProject,
  onDeleteProject,
  onDeployProject,
  onViewAllProjects,
  className,
}: UserDashboardProps): JSX.Element {
  return (
    <div className={cn('space-y-8', className)}>
      <WelcomeSection user={user} />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <QuickActions
            onCreateProject={onCreateProject}
            onBrowseTemplates={onBrowseTemplates}
            onViewDocumentation={onViewDocumentation}
            onGitHubSettings={onGitHubSettings}
          />
        </div>
        <div className="lg:col-span-1">
          <StatsSummary stats={usageStats} />
        </div>
      </div>

      <RecentProjectsSection
        projects={recentProjects}
        onViewProject={onViewProject}
        onEditProject={onEditProject}
        onDeleteProject={onDeleteProject}
        onDeployProject={onDeployProject}
        onViewAllProjects={onViewAllProjects}
        onCreateProject={onCreateProject}
      />

      <UsageStats data={usageStats} />
    </div>
  );
}

UserDashboard.displayName = 'UserDashboard';
