/// <reference types="node" />
import 'dotenv/config';

const config = {
  schema: './apps/api/src/db/schema.ts',
  out: './apps/api/src/db/migrations',
  driver: 'pg',
  dbCredentials: {
    connectionString: (process.env.DATABASE_URL ?? 'postgresql://localhost/ghost_agent') as string,
  },
} as const;

export default config;
