import { pgTable, uuid, varchar, text, timestamp, boolean, json, integer, bigint } from 'drizzle-orm/pg-core';
import { relations, type InferSelectModel } from 'drizzle-orm';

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

// Relations
export const usersRelations = relations(users, ({ many }: any) => ({
  projects: many(projects),
  sessions: many(sessions),
  auditLogs: many(auditLogs),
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
