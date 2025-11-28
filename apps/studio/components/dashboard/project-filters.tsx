import * as React from 'react';
import {
  MagnifyingGlassIcon,
  XMarkIcon,
  FunnelIcon,
} from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import type { ProjectStatus } from './project-card';

export type SortOption = 'name-asc' | 'name-desc' | 'date-asc' | 'date-desc' | 'language';
export type StatusFilter = ProjectStatus | 'all';

interface ProjectFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
  sortOption: SortOption;
  onSortChange: (value: SortOption) => void;
  totalCount: number;
  filteredCount: number;
  onClearFilters: () => void;
  className?: string;
}

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All Projects' },
  { value: 'active', label: 'Active' },
  { value: 'generating', label: 'Generating' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'archived', label: 'Archived' },
];

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'date-desc', label: 'Newest First' },
  { value: 'date-asc', label: 'Oldest First' },
  { value: 'name-asc', label: 'Name (A-Z)' },
  { value: 'name-desc', label: 'Name (Z-A)' },
  { value: 'language', label: 'Language' },
];

export function ProjectFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  sortOption,
  onSortChange,
  totalCount,
  filteredCount,
  onClearFilters,
  className,
}: ProjectFiltersProps): JSX.Element {
  const hasActiveFilters = search !== '' || statusFilter !== 'all';

  return (
    <div
      className={cn(
        'flex flex-col gap-4 p-4 rounded-none',
        'bg-white dark:bg-brutal-black',
        'border-4 border-brutal-black dark:border-white',
        'shadow-brutal',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FunnelIcon className="h-5 w-5 text-neon-purple" />
          <h3 className="font-heading font-bold text-lg">Filters</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-mono text-muted-foreground">
            Showing{' '}
            <span className="font-bold text-foreground">{filteredCount}</span>
            {' '}of{' '}
            <span className="font-bold text-foreground">{totalCount}</span>
            {' '}projects
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            variant="brutal"
            placeholder="Search projects..."
            value={search}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => onSearchChange(e.target.value)}
            className="pl-10"
          />
          {search && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          )}
        </div>

        <Select
          value={statusFilter}
          onValueChange={(value) => onStatusFilterChange(value as StatusFilter)}
        >
          <SelectTrigger variant="brutal" className="w-full sm:w-[180px]">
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

        <Select
          value={sortOption}
          onValueChange={(value) => onSortChange(value as SortOption)}
        >
          <SelectTrigger variant="brutal" className="w-full sm:w-[180px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent variant="brutal">
            {sortOptions.map((option) => (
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
            onClick={onClearFilters}
            className="whitespace-nowrap"
          >
            <XMarkIcon className="h-4 w-4" />
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  );
}

ProjectFilters.displayName = 'ProjectFilters';
