import 'dotenv/config';
import type { Config } from 'drizzle-kit';

const config: Config = {
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  driver: 'pg',
  dbCredentials: {
    connectionString: (process.env.DATABASE_URL ?? 'postgresql://localhost/ghost_agent') as string,
  },
} satisfies Config;

export default config;
