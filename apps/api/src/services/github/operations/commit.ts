/**
 * GitHub Commit Operations
 * Functions for commit-related GitHub API operations
 */

import type { GitHubClient } from './client.js';
import type { CommitInfo, CommitAuthor, FileChange, BranchInfo } from '../types.js';

/**
 * Options for creating a commit
 */
export interface CreateCommitOptions {
  owner: string;
  repo: string;
  message: string;
  tree: string;
  parents: string[];
  author?: {
    name: string;
    email: string;
    date?: string;
  };
  committer?: {
    name: string;
    email: string;
    date?: string;
  };
}

/**
 * Options for committing files in one operation
 */
export interface CommitFilesOptions {
  owner: string;
  repo: string;
  branch: string;
  files: FileChange[];
  message: string;
  author?: {
    name: string;
    email: string;
  };
  committer?: {
    name: string;
    email: string;
  };
  createBranch?: boolean;
  baseBranch?: string;
}

/**
 * Result of a commit files operation
 */
export interface CommitResult {
  commit: CommitInfo;
  branch: BranchInfo;
  tree: string;
}

/**
 * Tree entry for creating a Git tree
 */
interface TreeEntry {
  path: string;
  mode: '100644' | '100755' | '120000' | '160000' | '040000';
  type: 'blob' | 'tree' | 'commit';
  sha?: string;
  content?: string;
}

/**
 * GitHub API commit response
 */
interface GitHubCommitResponse {
  sha: string;
  node_id: string;
  url: string;
  html_url: string;
  author: {
    name: string;
    email: string;
    date: string;
  };
  committer: {
    name: string;
    email: string;
    date: string;
  };
  message: string;
  tree: {
    sha: string;
    url: string;
  };
  parents: Array<{
    sha: string;
    url: string;
  }>;
}

/**
 * GitHub API tree response
 */
interface GitHubTreeResponse {
  sha: string;
  url: string;
  tree: Array<{
    path: string;
    mode: string;
    type: string;
    sha: string;
    size?: number;
    url: string;
  }>;
  truncated: boolean;
}

/**
 * GitHub API blob response
 */
interface GitHubBlobResponse {
  sha: string;
  url: string;
}

/**
 * GitHub API ref response
 */
interface GitHubRefResponse {
  ref: string;
  object: {
    sha: string;
    type: string;
  };
}

/**
 * Commit Operations Class
 * Provides methods for creating commits, trees, and blobs via GitHub API
 */
export class CommitOperations {
  private readonly client: GitHubClient;

  constructor(client: GitHubClient) {
    this.client = client;
  }

  /**
   * Create a new commit
   * @param options - Commit creation options
   * @returns Information about the created commit
   */
  async createCommit(options: CreateCommitOptions): Promise<CommitInfo> {
    const { owner, repo, message, tree, parents, author, committer } = options;

    const body: Record<string, unknown> = {
      message,
      tree,
      parents,
    };

    if (author) {
      body.author = author;
    }

    if (committer) {
      body.committer = committer;
    }

    const response = await this.client.post<GitHubCommitResponse>(
      `/repos/${owner}/${repo}/git/commits`,
      body
    );

    return this.mapCommit(response.data);
  }

  /**
   * Create a Git tree from file changes
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param files - Array of file changes
   * @param baseTree - Base tree SHA (optional, for updating existing tree)
   * @returns SHA of the created tree
   */
  async createTree(
    owner: string,
    repo: string,
    files: FileChange[],
    baseTree?: string
  ): Promise<string> {
    const tree: TreeEntry[] = files.map(file => ({
      path: file.path,
      mode: file.mode,
      type: 'blob' as const,
      content: file.encoding === 'base64' 
        ? Buffer.from(file.content, 'base64').toString('utf-8')
        : file.content,
    }));

    const body: { tree: TreeEntry[]; base_tree?: string } = { tree };
    if (baseTree) {
      body.base_tree = baseTree;
    }

    const response = await this.client.post<GitHubTreeResponse>(
      `/repos/${owner}/${repo}/git/trees`,
      body
    );

    return response.data.sha;
  }

  /**
   * Create a blob from content
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param content - File content
   * @param encoding - Content encoding ('utf-8' or 'base64')
   * @returns SHA of the created blob
   */
  async createBlob(
    owner: string,
    repo: string,
    content: string,
    encoding: 'utf-8' | 'base64' = 'utf-8'
  ): Promise<string> {
    const response = await this.client.post<GitHubBlobResponse>(
      `/repos/${owner}/${repo}/git/blobs`,
      {
        content,
        encoding,
      }
    );

    return response.data.sha;
  }

  /**
   * Get commit information
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param sha - Commit SHA
   * @returns Commit information
   */
  async getCommit(owner: string, repo: string, sha: string): Promise<CommitInfo> {
    const response = await this.client.get<GitHubCommitResponse>(
      `/repos/${owner}/${repo}/git/commits/${sha}`
    );

    return this.mapCommit(response.data);
  }

  /**
   * High-level function to commit files in one operation
   * Creates blobs, tree, commit, and updates branch reference
   * @param options - Options for committing files
   * @returns Result containing commit info, branch info, and tree SHA
   */
  async commitFiles(options: CommitFilesOptions): Promise<CommitResult> {
    const {
      owner,
      repo,
      branch,
      files,
      message,
      author,
      committer,
      createBranch = false,
      baseBranch,
    } = options;

    let baseSha: string;
    let baseTreeSha: string;

    if (createBranch && baseBranch) {
      const baseRef = await this.client.get<GitHubRefResponse>(
        `/repos/${owner}/${repo}/git/ref/heads/${baseBranch}`
      );
      baseSha = baseRef.data.object.sha;
    } else {
      try {
        const branchRef = await this.client.get<GitHubRefResponse>(
          `/repos/${owner}/${repo}/git/ref/heads/${branch}`
        );
        baseSha = branchRef.data.object.sha;
      } catch (error) {
        if (createBranch) {
          const defaultBranchName = baseBranch || await this.getDefaultBranchName(owner, repo);
          const defaultRef = await this.client.get<GitHubRefResponse>(
            `/repos/${owner}/${repo}/git/ref/heads/${defaultBranchName}`
          );
          baseSha = defaultRef.data.object.sha;
        } else {
          throw error;
        }
      }
    }

    const baseCommit = await this.client.get<GitHubCommitResponse>(
      `/repos/${owner}/${repo}/git/commits/${baseSha}`
    );
    baseTreeSha = baseCommit.data.tree.sha;

    const treeSha = await this.createTree(owner, repo, files, baseTreeSha);

    const commitOptions: CreateCommitOptions = {
      owner,
      repo,
      message,
      tree: treeSha,
      parents: [baseSha],
    };

    if (author) {
      commitOptions.author = { ...author, date: new Date().toISOString() };
    }
    if (committer) {
      commitOptions.committer = { ...committer, date: new Date().toISOString() };
    }

    const commit = await this.createCommit(commitOptions);

    let branchInfo: BranchInfo;

    if (createBranch) {
      const refResponse = await this.client.post<GitHubRefResponse>(
        `/repos/${owner}/${repo}/git/refs`,
        {
          ref: `refs/heads/${branch}`,
          sha: commit.sha,
        }
      );
      branchInfo = {
        name: branch,
        sha: refResponse.data.object.sha,
        protected: false,
      };
    } else {
      const refResponse = await this.client.patch<GitHubRefResponse>(
        `/repos/${owner}/${repo}/git/refs/heads/${branch}`,
        {
          sha: commit.sha,
          force: false,
        }
      );
      branchInfo = {
        name: branch,
        sha: refResponse.data.object.sha,
        protected: false,
      };
    }

    return {
      commit,
      branch: branchInfo,
      tree: treeSha,
    };
  }

  /**
   * Get the default branch name for a repository
   */
  private async getDefaultBranchName(owner: string, repo: string): Promise<string> {
    const response = await this.client.get<{ default_branch: string }>(
      `/repos/${owner}/${repo}`
    );
    return response.data.default_branch;
  }

  /**
   * List commits in a repository
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param options - Listing options
   * @returns Array of commit information
   */
  async listCommits(
    owner: string,
    repo: string,
    options?: {
      sha?: string;
      path?: string;
      author?: string;
      since?: Date;
      until?: Date;
      perPage?: number;
      page?: number;
    }
  ): Promise<CommitInfo[]> {
    const params = new URLSearchParams();
    if (options?.sha) params.set('sha', options.sha);
    if (options?.path) params.set('path', options.path);
    if (options?.author) params.set('author', options.author);
    if (options?.since) params.set('since', options.since.toISOString());
    if (options?.until) params.set('until', options.until.toISOString());
    if (options?.perPage) params.set('per_page', String(options.perPage));
    if (options?.page) params.set('page', String(options.page));

    const queryString = params.toString();
    const endpoint = `/repos/${owner}/${repo}/commits${queryString ? `?${queryString}` : ''}`;

    interface CommitListItem {
      sha: string;
      commit: {
        message: string;
        author: {
          name: string;
          email: string;
          date: string;
        };
      };
      html_url: string;
    }

    const response = await this.client.get<CommitListItem[]>(endpoint);

    return response.data.map(item => ({
      sha: item.sha,
      message: item.commit.message,
      author: {
        name: item.commit.author.name,
        email: item.commit.author.email,
        date: new Date(item.commit.author.date),
      },
      timestamp: new Date(item.commit.author.date),
      url: item.html_url,
    }));
  }

  /**
   * Get the diff between two commits
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param base - Base commit SHA
   * @param head - Head commit SHA
   * @returns Diff information
   */
  async getCommitDiff(
    owner: string,
    repo: string,
    base: string,
    head: string
  ): Promise<{
    files: Array<{
      filename: string;
      status: 'added' | 'removed' | 'modified' | 'renamed' | 'copied' | 'changed' | 'unchanged';
      additions: number;
      deletions: number;
      changes: number;
      patch?: string;
    }>;
    totalAdditions: number;
    totalDeletions: number;
    totalChanges: number;
  }> {
    interface CompareResponse {
      files: Array<{
        filename: string;
        status: 'added' | 'removed' | 'modified' | 'renamed' | 'copied' | 'changed' | 'unchanged';
        additions: number;
        deletions: number;
        changes: number;
        patch?: string;
      }>;
    }

    const response = await this.client.get<CompareResponse>(
      `/repos/${owner}/${repo}/compare/${base}...${head}`
    );

    const files = response.data.files || [];
    
    return {
      files,
      totalAdditions: files.reduce((sum, f) => sum + f.additions, 0),
      totalDeletions: files.reduce((sum, f) => sum + f.deletions, 0),
      totalChanges: files.reduce((sum, f) => sum + f.changes, 0),
    };
  }

  /**
   * Map GitHub API commit response to CommitInfo
   */
  private mapCommit(data: GitHubCommitResponse): CommitInfo {
    return {
      sha: data.sha,
      message: data.message,
      author: {
        name: data.author.name,
        email: data.author.email,
        date: new Date(data.author.date),
      },
      timestamp: new Date(data.author.date),
      url: data.html_url,
    };
  }
}

/**
 * Create commit operations instance
 * @param client - GitHubClient instance
 * @returns CommitOperations instance
 */
export function createCommitOperations(client: GitHubClient): CommitOperations {
  return new CommitOperations(client);
}
