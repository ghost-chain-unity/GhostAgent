/**
 * Token Cache
 * In-memory LRU-like cache for GitHub installation tokens
 */

import type { InstallationToken } from '../types.js';

interface CacheEntry {
  token: InstallationToken;
  lastAccessed: number;
}

/**
 * Token cache with LRU-like eviction and automatic expiry handling
 */
export class TokenCache {
  private cache: Map<number, CacheEntry>;
  private readonly maxSize: number;
  private readonly expiryBufferMs: number;

  /**
   * Create a new TokenCache instance
   * @param maxSize - Maximum number of tokens to cache (default: 1000)
   * @param expiryBufferMinutes - Minutes before expiry to consider token invalid (default: 5)
   */
  constructor(maxSize: number = 1000, expiryBufferMinutes: number = 5) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.expiryBufferMs = expiryBufferMinutes * 60 * 1000;
  }

  /**
   * Get a cached installation token
   * @param installationId - GitHub installation ID
   * @returns The cached token if valid, null otherwise
   */
  get(installationId: number): InstallationToken | null {
    const entry = this.cache.get(installationId);
    
    if (!entry) {
      return null;
    }

    if (!this.isTokenValid(entry.token)) {
      this.cache.delete(installationId);
      return null;
    }

    entry.lastAccessed = Date.now();
    return entry.token;
  }

  /**
   * Cache an installation token
   * @param installationId - GitHub installation ID
   * @param token - Installation token to cache
   */
  set(installationId: number, token: InstallationToken): void {
    if (!this.isTokenValid(token)) {
      return;
    }

    if (this.cache.size >= this.maxSize && !this.cache.has(installationId)) {
      this.evictLRU();
    }

    this.cache.set(installationId, {
      token,
      lastAccessed: Date.now(),
    });
  }

  /**
   * Invalidate a cached token
   * @param installationId - GitHub installation ID
   */
  invalidate(installationId: number): void {
    this.cache.delete(installationId);
  }

  /**
   * Clear all cached tokens
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get the number of cached tokens
   * @returns Number of tokens in cache
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Check if an installation has a valid cached token
   * @param installationId - GitHub installation ID
   * @returns true if a valid token exists
   */
  has(installationId: number): boolean {
    return this.get(installationId) !== null;
  }

  /**
   * Get all installation IDs with valid cached tokens
   * @returns Array of installation IDs
   */
  keys(): number[] {
    const validKeys: number[] = [];
    
    for (const [id, entry] of this.cache.entries()) {
      if (this.isTokenValid(entry.token)) {
        validKeys.push(id);
      } else {
        this.cache.delete(id);
      }
    }
    
    return validKeys;
  }

  /**
   * Remove expired tokens from cache
   * @returns Number of tokens removed
   */
  prune(): number {
    let removed = 0;
    
    for (const [id, entry] of this.cache.entries()) {
      if (!this.isTokenValid(entry.token)) {
        this.cache.delete(id);
        removed++;
      }
    }
    
    return removed;
  }

  /**
   * Get time until token expires (in milliseconds)
   * @param installationId - GitHub installation ID
   * @returns Time until expiry in ms, or -1 if not cached
   */
  getTimeToExpiry(installationId: number): number {
    const entry = this.cache.get(installationId);
    
    if (!entry) {
      return -1;
    }

    return entry.token.expiresAt.getTime() - Date.now();
  }

  /**
   * Check if a token is valid (not expired or near expiry)
   * @param token - Installation token
   * @returns true if token is valid
   */
  private isTokenValid(token: InstallationToken): boolean {
    const now = Date.now();
    const expiresAt = token.expiresAt.getTime();
    return expiresAt - now > this.expiryBufferMs;
  }

  /**
   * Evict the least recently used token
   */
  private evictLRU(): void {
    let oldestId: number | null = null;
    let oldestTime = Infinity;

    for (const [id, entry] of this.cache.entries()) {
      if (entry.lastAccessed < oldestTime) {
        oldestTime = entry.lastAccessed;
        oldestId = id;
      }
    }

    if (oldestId !== null) {
      this.cache.delete(oldestId);
    }
  }
}

let globalTokenCache: TokenCache | null = null;

/**
 * Get the singleton token cache instance
 * @returns The global TokenCache instance
 */
export function getTokenCache(): TokenCache {
  if (!globalTokenCache) {
    globalTokenCache = new TokenCache();
  }
  return globalTokenCache;
}

/**
 * Reset the singleton token cache (useful for testing)
 */
export function resetTokenCache(): void {
  if (globalTokenCache) {
    globalTokenCache.clear();
  }
  globalTokenCache = null;
}
