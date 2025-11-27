/**
 * GitHub Branch Operations
 * Functions for branch-related GitHub API operations
 */

import type { GitHubClient } from './client.js';
import type { BranchInfo } from '../types.js';

/**
 * Git reference response from GitHub API
 */
interface GitHubRefResponse {
  ref: string;
  node_id: string;
  url: string;
  object: {
    sha: string;
    type: string;
    url: string;
  };
}

/**
 * Raw branch response from GitHub API
 */
interface GitHubBranchResponse {
  name: string;
  commit: {
    sha: string;
    url: string;
  };
  protected: boolean;
}

/**
 * Branch Operations Class
 * Provides methods for managing Git branches via GitHub API
 */
export class BranchOperations {
  private readonly client: GitHubClient;

  constructor(client: GitHubClient) {
    this.client = client;
  }

  /**
   * Create a new branch from an existing reference
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param branchName - Name for the new branch
   * @param baseSha - Base commit SHA (defaults to latest commit on default branch)
   * @returns Information about the created branch
   */
  async createBranch(
    owner: string,
    repo: string,
    branchName: string,
    baseSha?: string
  ): Promise<BranchInfo> {
    let sha = baseSha;

    if (!sha) {
      sha = await this.getLatestCommitSha(owner, repo);
    }

    const response = await this.client.post<GitHubRefResponse>(
      `/repos/${owner}/${repo}/git/refs`,
      {
        ref: `refs/heads/${branchName}`,
        sha,
      }
    );

    return {
      name: branchName,
      sha: response.data.object.sha,
      protected: false,
    };
  }

  /**
   * Get branch information
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param branchName - Branch name to retrieve
   * @returns Branch information or null if not found
   */
  async getBranch(
    owner: string,
    repo: string,
    branchName: string
  ): Promise<BranchInfo | null> {
    try {
      const response = await this.client.get<GitHubBranchResponse>(
        `/repos/${owner}/${repo}/branches/${branchName}`
      );

      return {
        name: response.data.name,
        sha: response.data.commit.sha,
        protected: response.data.protected,
      };
    } catch (error) {
      if (error instanceof Error && error.message.includes('not found')) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Delete a branch
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param branchName - Branch name to delete
   */
  async deleteBranch(
    owner: string,
    repo: string,
    branchName: string
  ): Promise<void> {
    await this.client.delete(
      `/repos/${owner}/${repo}/git/refs/heads/${branchName}`
    );
  }

  /**
   * Get the latest commit SHA for a branch
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param branch - Branch name (defaults to repository's default branch)
   * @returns Latest commit SHA
   */
  async getLatestCommitSha(
    owner: string,
    repo: string,
    branch?: string
  ): Promise<string> {
    let branchName = branch;

    if (!branchName) {
      const repoResponse = await this.client.get<{ default_branch: string }>(
        `/repos/${owner}/${repo}`
      );
      branchName = repoResponse.data.default_branch;
    }

    const response = await this.client.get<GitHubRefResponse>(
      `/repos/${owner}/${repo}/git/ref/heads/${branchName}`
    );

    return response.data.object.sha;
  }

  /**
   * Check if a branch exists
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param branchName - Branch name to check
   * @returns true if branch exists
   */
  async branchExists(
    owner: string,
    repo: string,
    branchName: string
  ): Promise<boolean> {
    const branch = await this.getBranch(owner, repo, branchName);
    return branch !== null;
  }

  /**
   * Update a branch to point to a new commit
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param branchName - Branch name to update
   * @param sha - New commit SHA
   * @param force - Force update even if not fast-forward
   * @returns Updated branch information
   */
  async updateBranch(
    owner: string,
    repo: string,
    branchName: string,
    sha: string,
    force: boolean = false
  ): Promise<BranchInfo> {
    const response = await this.client.patch<GitHubRefResponse>(
      `/repos/${owner}/${repo}/git/refs/heads/${branchName}`,
      {
        sha,
        force,
      }
    );

    return {
      name: branchName,
      sha: response.data.object.sha,
      protected: false,
    };
  }

  /**
   * Create a branch from another branch
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param newBranchName - Name for the new branch
   * @param sourceBranchName - Source branch to create from
   * @returns Information about the created branch
   */
  async createBranchFrom(
    owner: string,
    repo: string,
    newBranchName: string,
    sourceBranchName: string
  ): Promise<BranchInfo> {
    const sha = await this.getLatestCommitSha(owner, repo, sourceBranchName);
    return this.createBranch(owner, repo, newBranchName, sha);
  }

  /**
   * Get the merge base (common ancestor) of two branches
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param base - Base branch name or commit SHA
   * @param head - Head branch name or commit SHA
   * @returns Merge base commit SHA
   */
  async getMergeBase(
    owner: string,
    repo: string,
    base: string,
    head: string
  ): Promise<string> {
    const response = await this.client.get<{ merge_base_commit: { sha: string } }>(
      `/repos/${owner}/${repo}/compare/${base}...${head}`
    );

    return response.data.merge_base_commit.sha;
  }

  /**
   * Compare two branches or commits
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param base - Base branch or commit
   * @param head - Head branch or commit
   * @returns Comparison information
   */
  async compareBranches(
    owner: string,
    repo: string,
    base: string,
    head: string
  ): Promise<{
    status: 'diverged' | 'ahead' | 'behind' | 'identical';
    aheadBy: number;
    behindBy: number;
    totalCommits: number;
  }> {
    const response = await this.client.get<{
      status: 'diverged' | 'ahead' | 'behind' | 'identical';
      ahead_by: number;
      behind_by: number;
      total_commits: number;
    }>(`/repos/${owner}/${repo}/compare/${base}...${head}`);

    return {
      status: response.data.status,
      aheadBy: response.data.ahead_by,
      behindBy: response.data.behind_by,
      totalCommits: response.data.total_commits,
    };
  }
}

/**
 * Create branch operations instance
 * @param client - GitHubClient instance
 * @returns BranchOperations instance
 */
export function createBranchOperations(client: GitHubClient): BranchOperations {
  return new BranchOperations(client);
}
