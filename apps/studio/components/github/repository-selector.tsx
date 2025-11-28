import * as React from 'react';
import {
  MagnifyingGlassIcon,
  StarIcon,
  LockClosedIcon,
  GlobeAltIcon,
  PlusIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import { cn } from '../../lib/utils';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';

export interface Repository {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  private: boolean;
  defaultBranch: string;
  updatedAt: Date;
  htmlUrl?: string;
}

interface RepositorySelectorProps {
  repositories: Repository[];
  selectedRepository?: Repository | null;
  onSelect: (repository: Repository) => void;
  onCreateNew?: () => void;
  isLoading?: boolean;
  className?: string;
}

const languageColors: Record<string, string> = {
  TypeScript: 'bg-blue-500',
  JavaScript: 'bg-yellow-500',
  Python: 'bg-green-500',
  Go: 'bg-cyan-500',
  Rust: 'bg-orange-500',
  Java: 'bg-red-500',
  Ruby: 'bg-red-600',
  PHP: 'bg-purple-500',
  'C++': 'bg-pink-500',
  C: 'bg-gray-500',
};

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

function formatStars(stars: number): string {
  if (stars >= 1000) {
    return `${(stars / 1000).toFixed(1)}k`;
  }
  return stars.toString();
}

export function RepositorySelector({
  repositories,
  selectedRepository,
  onSelect,
  onCreateNew,
  isLoading = false,
  className,
}: RepositorySelectorProps): JSX.Element {
  const [searchQuery, setSearchQuery] = React.useState('');

  const filteredRepositories = React.useMemo(() => {
    if (!searchQuery.trim()) return repositories;
    const query = searchQuery.toLowerCase();
    return repositories.filter(
      (repo) =>
        repo.name.toLowerCase().includes(query) ||
        repo.description?.toLowerCase().includes(query) ||
        repo.language?.toLowerCase().includes(query)
    );
  }, [repositories, searchQuery]);

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            variant="brutal"
            placeholder="Search repositories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        {onCreateNew && (
          <Button variant="brutal" onClick={onCreateNew} className="gap-2">
            <PlusIcon className="h-4 w-4" />
            New Repo
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin h-6 w-6 border-2 border-brutal-black border-t-transparent rounded-full" />
          </div>
        ) : filteredRepositories.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            {searchQuery ? 'No repositories found matching your search.' : 'No repositories available.'}
          </div>
        ) : (
          filteredRepositories.map((repo) => (
            <Card
              key={repo.id}
              variant="brutal"
              className={cn(
                'p-4 cursor-pointer transition-all duration-200',
                selectedRepository?.id === repo.id
                  ? 'bg-neon-purple/10 border-neon-purple shadow-brutal-sm'
                  : 'hover:shadow-brutal-sm hover:-translate-x-0.5 hover:-translate-y-0.5'
              )}
              onClick={() => onSelect(repo)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-heading font-bold text-base truncate">
                      {repo.name}
                    </span>
                    <Badge
                      variant={repo.private ? 'outline' : 'secondary'}
                      size="sm"
                      className="gap-1"
                    >
                      {repo.private ? (
                        <>
                          <LockClosedIcon className="h-3 w-3" />
                          Private
                        </>
                      ) : (
                        <>
                          <GlobeAltIcon className="h-3 w-3" />
                          Public
                        </>
                      )}
                    </Badge>
                  </div>
                  {repo.description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {repo.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                {repo.language && (
                  <div className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        'h-3 w-3 rounded-full',
                        languageColors[repo.language] || 'bg-gray-400'
                      )}
                    />
                    <span>{repo.language}</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  {repo.stars > 0 ? (
                    <StarIconSolid className="h-3.5 w-3.5 text-yellow-500" />
                  ) : (
                    <StarIcon className="h-3.5 w-3.5" />
                  )}
                  <span>{formatStars(repo.stars)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <ClockIcon className="h-3.5 w-3.5" />
                  <span>{formatRelativeTime(repo.updatedAt)}</span>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

RepositorySelector.displayName = 'RepositorySelector';
