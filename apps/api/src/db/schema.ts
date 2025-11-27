import { pgTable, uuid, varchar, text, timestamp, boolean, json, integer, bigint, index } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const API_KEY_SCOPES = ['read:projects', 'write:projects', 'generate'] as const;
export type ApiKeyScope = typeof API_KEY_SCOPES[number];

export const GITHUB_TOKEN_SCOPES = ['repo', 'read:user', 'user:email', 'read:org'] as const;
export type GitHubTokenScope = typeof GITHUB_TOKEN_SCOPES[number];

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  githubId: varchar('github_id', { length: 100 }).unique(),
  avatarUrl: varchar('avatar_url', { length: 500 }),
  preferences: json('preferences'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const githubTokens = pgTable('github_tokens', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  accessToken: text('access_token').notNull(),
  refreshToken: text('refresh_token'),
  expiresAt: timestamp('expires_at'),
  scopes: json('scopes').$type<GitHubTokenScope[]>().notNull(),
  githubUserId: varchar('github_user_id', { length: 100 }).notNull(),
  githubUsername: varchar('github_username', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
}, (table) => ({
  userIdIdx: index('github_tokens_user_id_idx').on(table.userId),
  githubUserIdIdx: index('github_tokens_github_user_id_idx').on(table.githubUserId),
}));

export const projects = pgTable('projects', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  language: varchar('language', { length: 50 }),
  template: varchar('template', { length: 100 }),
  ipfsCid: varchar('ipfs_cid', { length: 100 }),
  metadata: json('metadata'),
  isPublic: boolean('is_public').default(false),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const projectFiles = pgTable('project_files', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  path: varchar('path', { length: 500 }).notNull(),
  content: text('content').notNull(),
  language: varchar('language', { length: 50 }),
  size: bigint('size', { mode: 'number' }),
  checksum: varchar('checksum', { length: 64 }),
});

export const ipfsContent = pgTable('ipfs_content', {
  id: uuid('id').primaryKey().defaultRandom(),
  cid: varchar('cid', { length: 100 }).notNull().unique(),
  contentType: varchar('content_type', { length: 50 }).notNull(),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
  fileName: varchar('file_name', { length: 255 }),
  fileSize: bigint('file_size', { mode: 'number' }),
  mimeType: varchar('mime_type', { length: 100 }),
  pinned: boolean('pinned').default(true),
  pinExpiry: timestamp('pin_expiry'),
  version: integer('version').default(1),
  createdAt: timestamp('created_at').defaultNow(),
});

export const sessions = pgTable('sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  token: varchar('token', { length: 500 }).notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  event: varchar('event', { length: 100 }).notNull(),
  action: varchar('action', { length: 50 }).notNull(),
  resourceType: varchar('resource_type', { length: 50 }),
  resourceId: uuid('resource_id'),
  changes: json('changes'),
  ipAddress: varchar('ip_address', { length: 45 }),
  userAgent: varchar('user_agent', { length: 500 }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const apiKeys = pgTable('api_keys', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  keyHash: varchar('key_hash', { length: 64 }).notNull().unique(),
  keyPrefix: varchar('key_prefix', { length: 12 }).notNull(),
  scopes: json('scopes').$type<ApiKeyScope[]>().notNull(),
  expiresAt: timestamp('expires_at'),
  lastUsedAt: timestamp('last_used_at'),
  lastUsedIp: varchar('last_used_ip', { length: 45 }),
  revokedAt: timestamp('revoked_at'),
  createdAt: timestamp('created_at').defaultNow(),
}, (table) => ({
  keyHashIdx: index('api_keys_key_hash_idx').on(table.keyHash),
  userIdIdx: index('api_keys_user_id_idx').on(table.userId),
}));

// Relations
export const usersRelations = relations(users, ({ many }: any) => ({
  projects: many(projects),
  sessions: many(sessions),
  auditLogs: many(auditLogs),
  apiKeys: many(apiKeys),
  githubTokens: many(githubTokens),
}));

export const githubTokensRelations = relations(githubTokens, ({ one }: any) => ({
  user: one(users, { fields: [githubTokens.userId], references: [users.id] }),
}));

export const apiKeysRelations = relations(apiKeys, ({ one }: any) => ({
  user: one(users, { fields: [apiKeys.userId], references: [users.id] }),
}));

export const projectsRelations = relations(projects, ({ one, many }: any) => ({
  user: one(users, { fields: [projects.userId], references: [users.id] }),
  files: many(projectFiles),
  ipfsContent: many(ipfsContent),
}));

export const projectFilesRelations = relations(projectFiles, ({ one }: any) => ({
  project: one(projects, { fields: [projectFiles.projectId], references: [projects.id] }),
}));

export const ipfsContentRelations = relations(ipfsContent, ({ one }: any) => ({
  project: one(projects, { fields: [ipfsContent.projectId], references: [projects.id] }),
}));
