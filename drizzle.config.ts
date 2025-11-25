/// <reference types="node" />
import 'dotenv/config';
// @ts-expect-error - drizzle-kit is dev dependency
import type { Config } from 'drizzle-kit';

const config = {
  schema: './apps/api/src/db/schema.ts',
  out: './apps/api/src/db/migrations',
  driver: 'pg',
  dbCredentials: {
    connectionString: (process.env.DATABASE_URL ?? 'postgresql://localhost/ghost_agent') as string,
  },
} as const;

export default config;
