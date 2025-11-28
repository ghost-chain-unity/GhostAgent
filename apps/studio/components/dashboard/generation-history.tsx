import * as React from 'react';
import { useState, useMemo } from 'react';
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  EyeIcon,
  ArrowPathIcon,
  TrashIcon,
  FunnelIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '../ui/pagination';

export type GenerationStatus = 'completed' | 'failed' | 'cancelled' | 'running';

export interface Generation {
  id: string;
  projectName: string;
  description: string;
  status: GenerationStatus;
  language: string;
  createdAt: Date;
  completedAt?: Date;
  duration?: number;
  errorMessage?: string;
}

interface GenerationHistoryProps {
  generations: Generation[];
  onView?: (generation: Generation) => void;
  onRerun?: (generation: Generation) => void;
  onDelete?: (generation: Generation) => void;
  itemsPerPage?: number;
  className?: string;
}

type StatusFilter = GenerationStatus | 'all';

const statusConfig: Record<
  GenerationStatus,
  { icon: React.ReactNode; label: string; color: string }
> = {
  completed: {
    icon: <CheckCircleIcon className="h-4 w-4" />,
    label: 'Completed',
    color: 'text-brutal-success bg-brutal-success/10 border-brutal-success',
  },
  failed: {
    icon: <XCircleIcon className="h-4 w-4" />,
    label: 'Failed',
    color: 'text-brutal-error bg-brutal-error/10 border-brutal-error',
  },
  cancelled: {
    icon: <ExclamationTriangleIcon className="h-4 w-4" />,
    label: 'Cancelled',
    color: 'text-brutal-yellow bg-brutal-yellow/10 border-brutal-yellow',
  },
  running: {
    icon: <ArrowPathIcon className="h-4 w-4 animate-spin" />,
    label: 'Running',
    color: 'text-neon-purple bg-neon-purple/10 border-neon-purple',
  },
};

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'running', label: 'Running' },
];

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return 'Just now';
  }
  if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes}m ago`;
  }
  if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours}h ago`;
  }
  if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400);
    return `${days}d ago`;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

function GenerationRow({
  generation,
  onView,
  onRerun,
  onDelete,
}: {
  generation: Generation;
  onView?: (generation: Generation) => void;
  onRerun?: (generation: Generation) => void;
  onDelete?: (generation: Generation) => void;
}): JSX.Element {
  const config = statusConfig[generation.status];

  return (
    <div
      className={cn(
        'group flex flex-col sm:flex-row sm:items-center gap-4 p-4',
        'border-b-2 border-brutal-black last:border-b-0',
        'hover:bg-muted/50 transition-colors'
      )}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className="font-heading font-bold text-foreground truncate">
            {generation.projectName}
          </h4>
          <Badge
            variant="brutal"
            className={cn(
              'flex items-center gap-1 text-xs border-2',
              config.color
            )}
          >
            {config.icon}
            {config.label}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground truncate mt-1">
          {generation.description}
        </p>
        {generation.status === 'failed' && generation.errorMessage && (
          <p className="text-xs text-brutal-error mt-1 truncate">
            Error: {generation.errorMessage}
          </p>
        )}
      </div>

      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-1">
          <span className="font-mono text-xs uppercase px-2 py-1 bg-muted rounded-none border-2 border-brutal-black">
            {generation.language}
          </span>
        </div>
        {generation.duration && (
          <div className="flex items-center gap-1 whitespace-nowrap">
            <ClockIcon className="h-4 w-4" />
            {formatDuration(generation.duration)}
          </div>
        )}
        <div className="whitespace-nowrap">
          {formatTimeAgo(generation.createdAt)}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="brutal-outline"
          size="icon-sm"
          onClick={() => onView?.(generation)}
          title="View details"
        >
          <EyeIcon className="h-4 w-4" />
        </Button>
        <Button
          variant="brutal-outline"
          size="icon-sm"
          onClick={() => onRerun?.(generation)}
          disabled={generation.status === 'running'}
          title="Re-run generation"
        >
          <ArrowPathIcon className="h-4 w-4" />
        </Button>
        <Button
          variant="brutal-outline"
          size="icon-sm"
          className="text-brutal-error hover:bg-brutal-error hover:text-white hover:border-brutal-error"
          onClick={() => onDelete?.(generation)}
          disabled={generation.status === 'running'}
          title="Delete generation"
        >
          <TrashIcon className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function GenerationHistory({
  generations,
  onView,
  onRerun,
  onDelete,
  itemsPerPage = 10,
  className,
}: GenerationHistoryProps): JSX.Element {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredGenerations = useMemo(() => {
    return generations.filter((gen) => {
      const matchesSearch =
        search === '' ||
        gen.projectName.toLowerCase().includes(search.toLowerCase()) ||
        gen.description.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === 'all' || gen.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [generations, search, statusFilter]);

  const totalPages = Math.ceil(filteredGenerations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedGenerations = filteredGenerations.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  React.useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  const hasActiveFilters = search !== '' || statusFilter !== 'all';

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-heading font-bold text-foreground">
          Generation History
        </h2>
        <span className="text-sm text-muted-foreground font-mono">
          {filteredGenerations.length} of {generations.length} generations
        </span>
      </div>

      <Card variant="brutal">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                variant="brutal"
                placeholder="Search by project name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <XMarkIcon className="h-4 w-4" />
                </button>
              )}
            </div>

            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as StatusFilter)}
            >
              <SelectTrigger variant="brutal" className="w-full sm:w-[180px]">
                <FunnelIcon className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent variant="brutal">
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                variant="brutal-outline"
                size="default"
                onClick={handleClearFilters}
              >
                <XMarkIcon className="h-4 w-4" />
                Clear
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {paginatedGenerations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4">
              <div className="p-4 rounded-none bg-muted/50 border-4 border-dashed border-muted-foreground/30 mb-4">
                <ClockIcon className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-heading font-bold text-foreground mb-2">
                No generations found
              </h3>
              <p className="text-muted-foreground text-center max-w-md">
                {generations.length === 0
                  ? "You haven't run any generations yet. Start by creating a new project!"
                  : 'No generations match your current filters.'}
              </p>
              {hasActiveFilters && (
                <Button
                  variant="brutal-outline"
                  className="mt-4"
                  onClick={handleClearFilters}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y-0">
              {paginatedGenerations.map((generation) => (
                <GenerationRow
                  key={generation.id}
                  generation={generation}
                  onView={onView}
                  onRerun={onRerun}
                  onDelete={onDelete}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className={cn(
                  currentPage === 1 && 'pointer-events-none opacity-50'
                )}
              />
            </PaginationItem>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <PaginationItem key={page}>
                <PaginationLink
                  onClick={() => setCurrentPage(page)}
                  isActive={currentPage === page}
                >
                  {page}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className={cn(
                  currentPage === totalPages && 'pointer-events-none opacity-50'
                )}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}

GenerationHistory.displayName = 'GenerationHistory';
