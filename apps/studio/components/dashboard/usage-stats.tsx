import * as React from 'react';
import {
  ChartBarIcon,
  CheckCircleIcon,
  ClockIcon,
  CodeBracketIcon,
  ArrowTrendingUpIcon,
} from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';

export interface UsageStatsData {
  totalGenerations: number;
  successRate: number;
  averageGenerationTime: number;
  languageStats: LanguageStat[];
  recentActivity: ActivityItem[];
  quotaUsed: number;
  quotaLimit: number;
}

export interface LanguageStat {
  language: string;
  count: number;
  percentage: number;
  color: string;
}

export interface ActivityItem {
  id: string;
  action: string;
  projectName: string;
  timestamp: Date;
  status: 'success' | 'failed' | 'pending';
}

interface UsageStatsProps {
  data: UsageStatsData;
  className?: string;
}

const languageColors: Record<string, string> = {
  typescript: 'bg-blue-500',
  javascript: 'bg-yellow-500',
  python: 'bg-green-500',
  go: 'bg-cyan-500',
  rust: 'bg-orange-500',
};

function formatTime(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return 'Just now';
  }
  if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  }
  if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  }
  const days = Math.floor(diffInSeconds / 86400);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

function StatCard({
  icon,
  label,
  value,
  subValue,
  trend,
  className,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subValue?: string;
  trend?: 'up' | 'down' | 'neutral';
  className?: string;
}): JSX.Element {
  return (
    <Card variant="brutal" className={cn('relative overflow-hidden', className)}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="p-2 rounded-none bg-neon-purple/10 border-2 border-neon-purple/30">
            {icon}
          </div>
          {trend && (
            <div
              className={cn(
                'flex items-center gap-1 text-xs font-bold',
                trend === 'up' && 'text-brutal-success',
                trend === 'down' && 'text-brutal-error',
                trend === 'neutral' && 'text-muted-foreground'
              )}
            >
              <ArrowTrendingUpIcon
                className={cn(
                  'h-3 w-3',
                  trend === 'down' && 'rotate-180'
                )}
              />
              {trend === 'up' ? '+12%' : trend === 'down' ? '-5%' : '0%'}
            </div>
          )}
        </div>
        <div className="mt-3">
          <p className="text-2xl font-heading font-black text-foreground">
            {value}
          </p>
          <p className="text-sm text-muted-foreground font-medium">{label}</p>
          {subValue && (
            <p className="text-xs text-muted-foreground mt-1">{subValue}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function LanguageChart({
  stats,
  className,
}: {
  stats: LanguageStat[];
  className?: string;
}): JSX.Element {
  return (
    <Card variant="brutal" className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <CodeBracketIcon className="h-5 w-5 text-neon-purple" />
          Most Used Languages
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {stats.map((stat) => (
          <div key={stat.language} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium capitalize">{stat.language}</span>
              <span className="text-muted-foreground font-mono">
                {stat.count} ({stat.percentage}%)
              </span>
            </div>
            <div className="h-2 bg-muted rounded-none border-2 border-brutal-black overflow-hidden">
              <div
                className={cn(
                  'h-full transition-all duration-500',
                  languageColors[stat.language] || 'bg-neon-purple'
                )}
                style={{ width: `${stat.percentage}%` }}
              />
            </div>
          </div>
        ))}
        {stats.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            No language data yet
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function ActivityTimeline({
  activities,
  className,
}: {
  activities: ActivityItem[];
  className?: string;
}): JSX.Element {
  const statusConfig = {
    success: { color: 'bg-brutal-success', label: 'Completed' },
    failed: { color: 'bg-brutal-error', label: 'Failed' },
    pending: { color: 'bg-neon-purple animate-pulse', label: 'In Progress' },
  };

  return (
    <Card variant="brutal" className={className}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <ClockIcon className="h-5 w-5 text-neon-purple" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activities.map((activity) => (
            <div
              key={activity.id}
              className="flex items-start gap-3 p-2 rounded-none border-2 border-transparent hover:border-muted transition-colors"
            >
              <div className="mt-1">
                <span
                  className={cn(
                    'block h-2 w-2 rounded-full',
                    statusConfig[activity.status].color
                  )}
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {activity.action}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {activity.projectName}
                </p>
              </div>
              <div className="text-xs text-muted-foreground whitespace-nowrap">
                {formatTimeAgo(activity.timestamp)}
              </div>
            </div>
          ))}
          {activities.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No recent activity
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function UsageQuota({
  used,
  limit,
  className,
}: {
  used: number;
  limit: number;
  className?: string;
}): JSX.Element {
  const percentage = Math.min((used / limit) * 100, 100);
  const isWarning = percentage >= 80;
  const isCritical = percentage >= 95;

  return (
    <Card variant="brutal" className={className}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Usage Quota</CardTitle>
          <Badge
            variant={isCritical ? 'brutal-error' : isWarning ? 'brutal' : 'brutal-success'}
          >
            {used} / {limit}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="h-4 bg-muted rounded-none border-2 border-brutal-black overflow-hidden">
            <div
              className={cn(
                'h-full transition-all duration-500',
                isCritical
                  ? 'bg-brutal-error'
                  : isWarning
                  ? 'bg-brutal-yellow'
                  : 'bg-brutal-success'
              )}
              style={{ width: `${percentage}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {limit - used} generations remaining this month
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function UsageStats({ data, className }: UsageStatsProps): JSX.Element {
  return (
    <div className={cn('space-y-6', className)}>
      <h2 className="text-xl font-heading font-bold text-foreground">
        Usage Statistics
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<ChartBarIcon className="h-5 w-5 text-neon-purple" />}
          label="Total Generations"
          value={data.totalGenerations}
          trend="up"
        />
        <StatCard
          icon={<CheckCircleIcon className="h-5 w-5 text-brutal-success" />}
          label="Success Rate"
          value={`${data.successRate}%`}
          subValue="Last 30 days"
          trend="up"
        />
        <StatCard
          icon={<ClockIcon className="h-5 w-5 text-neon-cyan" />}
          label="Avg. Generation Time"
          value={formatTime(data.averageGenerationTime)}
          trend="neutral"
        />
        <UsageQuota
          used={data.quotaUsed}
          limit={data.quotaLimit}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <LanguageChart stats={data.languageStats} />
        <ActivityTimeline activities={data.recentActivity} />
      </div>
    </div>
  );
}

UsageStats.displayName = 'UsageStats';
