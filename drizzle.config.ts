import 'dotenv/config';
import type { Config } from 'drizzle-kit';

export default {
  schema: './apps/api/src/db/schema.ts',
  out: './apps/api/src/db/migrations',
  driver: 'pg',
  dbCredentials: {
    connectionString: process.env.DATABASE_URL || 'postgresql://localhost/ghost_agent',
  },
} satisfies Config;
