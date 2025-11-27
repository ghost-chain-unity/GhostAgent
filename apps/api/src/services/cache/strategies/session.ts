import { cacheClient } from '../client.js';
import { cacheKeys } from '../keys.js';
import { TTL } from '../config.js';
import { withRetry } from '../retry.js';

export interface SessionData {
  userId: string;
  email?: string;
  name?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
  createdAt: number;
  lastAccessedAt: number;
  metadata?: Record<string, unknown>;
}

export interface SessionOptions {
  ttl?: number;
  slidingExpiration?: boolean;
}

class SessionCache {
  private readonly defaultTTL = TTL.SESSION;

  async create(
    userId: string,
    sessionId: string,
    data: Omit<SessionData, 'createdAt' | 'lastAccessedAt'>,
    options: SessionOptions = {}
  ): Promise<string> {
    const ttl = options.ttl ?? this.defaultTTL;
    const key = cacheKeys.session(userId, sessionId);
    
    const sessionData: SessionData = {
      ...data,
      userId,
      createdAt: Date.now(),
      lastAccessedAt: Date.now(),
    };

    await withRetry(async () => {
      await cacheClient.set(key, sessionData, ttl);
    });

    await this.addToUserSessions(userId, sessionId);

    return sessionId;
  }

  async get(userId: string, sessionId: string): Promise<SessionData | null> {
    const key = cacheKeys.session(userId, sessionId);
    
    return withRetry(async () => cacheClient.get<SessionData>(key));
  }

  async getAndRefresh(
    userId: string,
    sessionId: string,
    options: SessionOptions = {}
  ): Promise<SessionData | null> {
    const key = cacheKeys.session(userId, sessionId);
    
    const session = await withRetry(async () => 
      cacheClient.get<SessionData>(key)
    );

    if (!session) {
      return null;
    }

    if (options.slidingExpiration !== false) {
      session.lastAccessedAt = Date.now();
      const ttl = options.ttl ?? this.defaultTTL;
      
      await withRetry(async () => {
        await cacheClient.set(key, session, ttl);
      });
    }

    return session;
  }

  async update(
    userId: string,
    sessionId: string,
    data: Partial<SessionData>,
    options: SessionOptions = {}
  ): Promise<boolean> {
    const key = cacheKeys.session(userId, sessionId);
    
    const existing = await this.get(userId, sessionId);
    if (!existing) {
      return false;
    }

    const updated: SessionData = {
      ...existing,
      ...data,
      lastAccessedAt: Date.now(),
    };

    const ttl = options.ttl ?? this.defaultTTL;
    await withRetry(async () => {
      await cacheClient.set(key, updated, ttl);
    });

    return true;
  }

  async delete(userId: string, sessionId: string): Promise<boolean> {
    const key = cacheKeys.session(userId, sessionId);
    
    const deleted = await withRetry(async () => cacheClient.del(key));
    
    await this.removeFromUserSessions(userId, sessionId);
    
    return deleted > 0;
  }

  async deleteAllForUser(userId: string): Promise<number> {
    const sessionsKey = cacheKeys.session(userId, 'sessions');
    
    const sessions = await withRetry(async () => 
      cacheClient.get<string[]>(sessionsKey)
    );

    if (!sessions || sessions.length === 0) {
      return 0;
    }

    let deleted = 0;
    for (const sessionId of sessions) {
      const key = cacheKeys.session(userId, sessionId);
      const result = await withRetry(async () => cacheClient.del(key));
      if (result > 0) deleted++;
    }

    await withRetry(async () => cacheClient.del(sessionsKey));

    return deleted;
  }

  async getUserSessions(userId: string): Promise<string[]> {
    const sessionsKey = cacheKeys.session(userId, 'sessions');
    
    const sessions = await withRetry(async () => 
      cacheClient.get<string[]>(sessionsKey)
    );

    return sessions ?? [];
  }

  private async addToUserSessions(
    userId: string,
    sessionId: string
  ): Promise<void> {
    const sessionsKey = cacheKeys.session(userId, 'sessions');
    
    const sessions = await this.getUserSessions(userId);
    if (!sessions.includes(sessionId)) {
      sessions.push(sessionId);
      await withRetry(async () => {
        await cacheClient.set(sessionsKey, sessions, TTL.SESSION);
      });
    }
  }

  private async removeFromUserSessions(
    userId: string,
    sessionId: string
  ): Promise<void> {
    const sessionsKey = cacheKeys.session(userId, 'sessions');
    
    const sessions = await this.getUserSessions(userId);
    const filtered = sessions.filter(s => s !== sessionId);
    
    if (filtered.length !== sessions.length) {
      await withRetry(async () => {
        await cacheClient.set(sessionsKey, filtered, TTL.SESSION);
      });
    }
  }

  async exists(userId: string, sessionId: string): Promise<boolean> {
    const key = cacheKeys.session(userId, sessionId);
    return withRetry(async () => cacheClient.exists(key));
  }

  async touch(userId: string, sessionId: string): Promise<boolean> {
    const key = cacheKeys.session(userId, sessionId);
    const ttl = this.defaultTTL;
    
    return withRetry(async () => cacheClient.expire(key, ttl));
  }
}

export const sessionCache = new SessionCache();

export { SessionCache };
