import * as React from 'react';
import {
  DocumentPlusIcon,
  DocumentMinusIcon,
  DocumentTextIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';
import { cn } from '../../lib/utils';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

export type FileChangeType = 'added' | 'modified' | 'deleted' | 'renamed';

export interface FileChange {
  path: string;
  type: FileChangeType;
  additions?: number;
  deletions?: number;
  oldPath?: string;
}

export interface Branch {
  name: string;
  sha: string;
  protected: boolean;
}

interface CommitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileChanges: FileChange[];
  branches: Branch[];
  defaultBranch?: string;
  selectedBranch?: string;
  onCommit: (options: {
    message: string;
    description?: string;
    targetBranch: string;
    createPR: boolean;
    prTitle?: string;
  }) => void;
  isLoading?: boolean;
  className?: string;
}

const fileChangeIcons: Record<FileChangeType, React.ReactNode> = {
  added: <DocumentPlusIcon className="h-4 w-4 text-brutal-success" />,
  modified: <DocumentTextIcon className="h-4 w-4 text-neon-purple" />,
  deleted: <DocumentMinusIcon className="h-4 w-4 text-brutal-error" />,
  renamed: <ArrowPathIcon className="h-4 w-4 text-neon-cyan" />,
};

const fileChangeBadgeVariants: Record<FileChangeType, 'brutal-success' | 'gradient' | 'brutal-error' | 'secondary'> = {
  added: 'brutal-success',
  modified: 'gradient',
  deleted: 'brutal-error',
  renamed: 'secondary',
};

export function CommitDialog({
  open,
  onOpenChange,
  fileChanges,
  branches,
  defaultBranch,
  selectedBranch,
  onCommit,
  isLoading = false,
  className,
}: CommitDialogProps): JSX.Element {
  const [commitMessage, setCommitMessage] = React.useState('');
  const [commitDescription, setCommitDescription] = React.useState('');
  const [targetBranch, setTargetBranch] = React.useState(selectedBranch || defaultBranch || '');
  const [createPR, setCreatePR] = React.useState(false);
  const [prTitle, setPrTitle] = React.useState('');

  React.useEffect(() => {
    if (open) {
      setTargetBranch(selectedBranch || defaultBranch || '');
    }
  }, [open, selectedBranch, defaultBranch]);

  const handleSubmit = () => {
    if (commitMessage.trim()) {
      onCommit({
        message: commitMessage.trim(),
        description: commitDescription.trim() || undefined,
        targetBranch,
        createPR,
        prTitle: createPR ? prTitle.trim() || commitMessage.trim() : undefined,
      });
    }
  };

  const handleClose = () => {
    setCommitMessage('');
    setCommitDescription('');
    setCreatePR(false);
    setPrTitle('');
    onOpenChange(false);
  };

  const changesSummary = React.useMemo(() => {
    const summary = { added: 0, modified: 0, deleted: 0, renamed: 0 };
    fileChanges.forEach((change) => {
      summary[change.type]++;
    });
    return summary;
  }, [fileChanges]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent variant="brutal" className={cn('max-w-2xl', className)}>
        <DialogHeader>
          <DialogTitle>Commit Changes</DialogTitle>
          <DialogDescription>
            Review your changes and create a commit.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold uppercase tracking-wider">
                Files Changed ({fileChanges.length})
              </label>
              <div className="flex items-center gap-2">
                {changesSummary.added > 0 && (
                  <Badge variant="brutal-success" size="sm">
                    +{changesSummary.added}
                  </Badge>
                )}
                {changesSummary.modified > 0 && (
                  <Badge variant="gradient" size="sm">
                    ~{changesSummary.modified}
                  </Badge>
                )}
                {changesSummary.deleted > 0 && (
                  <Badge variant="brutal-error" size="sm">
                    -{changesSummary.deleted}
                  </Badge>
                )}
              </div>
            </div>
            <div className="max-h-[150px] overflow-y-auto border-2 border-brutal-black rounded-none bg-muted/30">
              {fileChanges.map((change, index) => (
                <div
                  key={`${change.path}-${index}`}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2',
                    index !== fileChanges.length - 1 && 'border-b border-muted'
                  )}
                >
                  {fileChangeIcons[change.type]}
                  <span className="flex-1 font-mono text-sm truncate">
                    {change.type === 'renamed' && change.oldPath
                      ? `${change.oldPath} → ${change.path}`
                      : change.path}
                  </span>
                  {(change.additions !== undefined || change.deletions !== undefined) && (
                    <div className="flex items-center gap-1 text-xs font-mono">
                      {change.additions !== undefined && change.additions > 0 && (
                        <span className="text-brutal-success">+{change.additions}</span>
                      )}
                      {change.deletions !== undefined && change.deletions > 0 && (
                        <span className="text-brutal-error">-{change.deletions}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold uppercase tracking-wider">
              Commit Message <span className="text-brutal-error">*</span>
            </label>
            <Input
              variant="brutal"
              placeholder="Add feature, fix bug, update docs..."
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold uppercase tracking-wider">
              Description (Optional)
            </label>
            <Textarea
              variant="brutal"
              placeholder="Add more details about this commit..."
              value={commitDescription}
              onChange={(e) => setCommitDescription(e.target.value)}
              className="min-h-[80px]"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold uppercase tracking-wider">
              Target Branch
            </label>
            <Select value={targetBranch} onValueChange={setTargetBranch}>
              <SelectTrigger variant="brutal">
                <SelectValue placeholder="Select target branch" />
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

          <div className="flex items-start gap-3 p-4 bg-muted/30 border-2 border-dashed border-neon-purple/50 rounded-none">
            <input
              type="checkbox"
              id="create-pr"
              checked={createPR}
              onChange={(e) => setCreatePR(e.target.checked)}
              className="mt-1 h-4 w-4 rounded-none border-2 border-brutal-black accent-neon-purple"
            />
            <div className="flex-1">
              <label
                htmlFor="create-pr"
                className="text-sm font-bold uppercase tracking-wider cursor-pointer"
              >
                Create Pull Request
              </label>
              <p className="text-xs text-muted-foreground mt-1">
                Open a pull request to merge these changes into {defaultBranch || 'the default branch'}.
              </p>
              {createPR && (
                <div className="mt-3">
                  <Input
                    variant="brutal"
                    placeholder="PR title (defaults to commit message)"
                    value={prTitle}
                    onChange={(e) => setPrTitle(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="brutal-outline" onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            variant="brutal"
            onClick={handleSubmit}
            disabled={!commitMessage.trim() || !targetBranch || isLoading}
            className="gap-2"
          >
            {isLoading ? (
              <>
                <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                Committing...
              </>
            ) : (
              <>
                Commit {createPR ? '& Create PR' : 'Changes'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

CommitDialog.displayName = 'CommitDialog';
