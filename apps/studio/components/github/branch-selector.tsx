import * as React from 'react';
import {
  ChevronDownIcon,
  PlusIcon,
  ShieldCheckIcon,
  CheckIcon,
} from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';

export interface Branch {
  name: string;
  sha: string;
  protected: boolean;
  isDefault?: boolean;
  lastCommit?: {
    message: string;
    author: string;
    date: Date;
  };
}

interface BranchSelectorProps {
  branches: Branch[];
  selectedBranch?: Branch | null;
  defaultBranch?: string;
  onSelect: (branch: Branch) => void;
  onCreateBranch?: (name: string, sourceBranch: string) => void;
  isLoading?: boolean;
  className?: string;
}

function formatCommitDate(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  
  if (diffHours < 1) return 'Just now';
  if (diffHours === 1) return '1 hour ago';
  if (diffHours < 24) return `${diffHours} hours ago`;
  
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 7) return `${diffDays} days ago`;
  
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function truncateCommitMessage(message: string, maxLength: number = 50): string {
  const firstLine = message.split('\n')[0];
  if (firstLine.length <= maxLength) return firstLine;
  return `${firstLine.substring(0, maxLength)}...`;
}

export function BranchSelector({
  branches,
  selectedBranch,
  defaultBranch,
  onSelect,
  onCreateBranch,
  isLoading = false,
  className,
}: BranchSelectorProps): JSX.Element {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = React.useState(false);
  const [newBranchName, setNewBranchName] = React.useState('');
  const [sourceBranch, setSourceBranch] = React.useState(defaultBranch || '');

  const handleCreateBranch = () => {
    if (newBranchName.trim() && onCreateBranch) {
      onCreateBranch(newBranchName.trim(), sourceBranch);
      setNewBranchName('');
      setIsCreateDialogOpen(false);
    }
  };

  const sortedBranches = React.useMemo(() => {
    return [...branches].sort((a, b) => {
      if (a.name === defaultBranch) return -1;
      if (b.name === defaultBranch) return 1;
      if (a.protected && !b.protected) return -1;
      if (!a.protected && b.protected) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [branches, defaultBranch]);

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <Select
            value={selectedBranch?.name || ''}
            onValueChange={(value) => {
              const branch = branches.find((b) => b.name === value);
              if (branch) onSelect(branch);
            }}
          >
            <SelectTrigger variant="brutal" className="w-full">
              <SelectValue placeholder="Select a branch">
                {selectedBranch && (
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{selectedBranch.name}</span>
                    {selectedBranch.name === defaultBranch && (
                      <Badge variant="outline" size="sm">
                        default
                      </Badge>
                    )}
                    {selectedBranch.protected && (
                      <ShieldCheckIcon className="h-4 w-4 text-neon-cyan" />
                    )}
                  </div>
                )}
              </SelectValue>
            </SelectTrigger>
            <SelectContent variant="brutal">
              {isLoading ? (
                <div className="flex items-center justify-center py-4">
                  <div className="animate-spin h-5 w-5 border-2 border-brutal-black border-t-transparent rounded-full" />
                </div>
              ) : sortedBranches.length === 0 ? (
                <div className="text-center py-4 text-sm text-muted-foreground">
                  No branches available
                </div>
              ) : (
                sortedBranches.map((branch) => (
                  <SelectItem
                    key={branch.name}
                    value={branch.name}
                    className="cursor-pointer"
                  >
                    <div className="flex items-center justify-between w-full gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{branch.name}</span>
                        {branch.name === defaultBranch && (
                          <Badge variant="outline" size="sm">
                            default
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {branch.protected && (
                          <ShieldCheckIcon className="h-4 w-4 text-neon-cyan" title="Protected branch" />
                        )}
                        {selectedBranch?.name === branch.name && (
                          <CheckIcon className="h-4 w-4 text-brutal-success" />
                        )}
                      </div>
                    </div>
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
        {onCreateBranch && (
          <Button
            variant="brutal-outline"
            onClick={() => setIsCreateDialogOpen(true)}
            className="gap-2"
          >
            <PlusIcon className="h-4 w-4" />
            New Branch
          </Button>
        )}
      </div>

      {selectedBranch?.lastCommit && (
        <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg border-2 border-dashed border-muted-foreground/30">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">
              {truncateCommitMessage(selectedBranch.lastCommit.message)}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              <span className="font-medium">{selectedBranch.lastCommit.author}</span>
              {' committed '}
              {formatCommitDate(selectedBranch.lastCommit.date)}
            </p>
          </div>
          <code className="text-xs font-mono bg-muted px-2 py-1 rounded">
            {selectedBranch.sha.substring(0, 7)}
          </code>
        </div>
      )}

      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent variant="brutal">
          <DialogHeader>
            <DialogTitle>Create New Branch</DialogTitle>
            <DialogDescription>
              Create a new branch from an existing branch.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-bold uppercase tracking-wider">
                Branch Name
              </label>
              <Input
                variant="brutal"
                placeholder="feature/my-new-feature"
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold uppercase tracking-wider">
                Source Branch
              </label>
              <Select value={sourceBranch} onValueChange={setSourceBranch}>
                <SelectTrigger variant="brutal">
                  <SelectValue placeholder="Select source branch" />
                </SelectTrigger>
                <SelectContent variant="brutal">
                  {branches.map((branch) => (
                    <SelectItem key={branch.name} value={branch.name}>
                      <div className="flex items-center gap-2">
                        <span>{branch.name}</span>
                        {branch.name === defaultBranch && (
                          <Badge variant="outline" size="sm">
                            default
                          </Badge>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="brutal-outline"
              onClick={() => setIsCreateDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="brutal"
              onClick={handleCreateBranch}
              disabled={!newBranchName.trim()}
            >
              Create Branch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

BranchSelector.displayName = 'BranchSelector';
