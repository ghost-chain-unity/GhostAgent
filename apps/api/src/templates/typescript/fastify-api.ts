import type { Template } from '../types.js';

export const fastifyApiTemplate: Template = {
  id: 'fastify-api',
  name: 'Fastify REST API',
  description: 'High-performance Fastify REST API with TypeScript and validation',
  language: 'typescript',
  framework: 'fastify',
  version: '1.0.0',
  tags: ['typescript', 'fastify', 'api', 'rest', 'performance'],
  files: [
    {
      path: 'package.json',
      content: `{
  "name": "{{projectName}}",
  "version": "1.0.0",
  "description": "{{description}}",
  "main": "dist/index.js",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "type-check": "tsc --noEmit"
  },
  "dependencies": {
    "@fastify/cors": "^8.4.1",
    "@fastify/helmet": "^11.1.1",
    "dotenv": "^16.3.1",
    "fastify": "^4.24.3",
    "zod": "^3.22.4"
  },
  "devDependencies": {
    "@types/node": "^20.10.0",
    "tsx": "^4.6.2",
    "typescript": "^5.3.0"
  },
  "keywords": ["fastify", "api", "typescript"],
  "author": "{{author}}",
  "license": "MIT"
}`,
    },
    {
      path: 'tsconfig.json',
      content: `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "outDir": "dist",
    "rootDir": "src",
    "declaration": true
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}`,
    },
    {
      path: 'src/index.ts',
      content: `import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { healthRoutes } from './routes/health.js';
import { itemRoutes } from './routes/items.js';

const PORT = parseInt(process.env.PORT ?? '3000');
const HOST = process.env.HOST ?? '0.0.0.0';

async function buildApp() {
  const app = Fastify({
    logger: true,
  });

  await app.register(cors);
  await app.register(helmet);

  await app.register(healthRoutes);
  await app.register(itemRoutes, { prefix: '/api/v1' });

  return app;
}

async function start() {
  const app = await buildApp();

  try {
    await app.listen({ port: PORT, host: HOST });
    console.log(\`{{projectName}} running at http://\${HOST}:\${PORT}\`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

start();
`,
    },
    {
      path: 'src/routes/health.ts',
      content: `import type { FastifyInstance } from 'fastify';

export async function healthRoutes(app: FastifyInstance) {
  app.get('/health', async () => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  });
}
`,
    },
    {
      path: 'src/routes/items.ts',
      content: `import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';

const CreateItemSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
});

type CreateItemInput = z.infer<typeof CreateItemSchema>;

interface Item {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
}

const items: Item[] = [];

export async function itemRoutes(app: FastifyInstance) {
  app.get('/items', async () => {
    return {
      items,
      total: items.length,
    };
  });

  app.get<{ Params: { id: string } }>('/items/:id', async (request, reply) => {
    const item = items.find(i => i.id === request.params.id);
    
    if (!item) {
      return reply.code(404).send({
        error: 'Item not found',
      });
    }

    return item;
  });

  app.post<{ Body: CreateItemInput }>('/items', async (request, reply) => {
    try {
      const validated = CreateItemSchema.parse(request.body);
      
      const newItem: Item = {
        id: crypto.randomUUID(),
        name: validated.name,
        description: validated.description,
        createdAt: new Date(),
      };

      items.push(newItem);
      return reply.code(201).send(newItem);
    } catch (error) {
      return reply.code(400).send({
        error: 'Validation failed',
        details: error,
      });
    }
  });

  app.delete<{ Params: { id: string } }>('/items/:id', async (request, reply) => {
    const index = items.findIndex(i => i.id === request.params.id);
    
    if (index === -1) {
      return reply.code(404).send({
        error: 'Item not found',
      });
    }

    items.splice(index, 1);
    return reply.code(204).send();
  });
}
`,
    },
    {
      path: '.env.example',
      content: `PORT=3000
HOST=0.0.0.0
NODE_ENV=development
`,
    },
    {
      path: '.gitignore',
      content: `node_modules/
dist/
.env
.env.local
*.log
.DS_Store
`,
    },
  ],
  optionalFiles: {
    readme: [
      {
        path: 'README.md',
        content: `# {{projectName}}

{{description}}

## Getting Started

\`\`\`bash
npm install
cp .env.example .env
npm run dev
\`\`\`

## API Endpoints

- \`GET /health\` - Health check
- \`GET /api/v1/items\` - List all items
- \`GET /api/v1/items/:id\` - Get item by ID
- \`POST /api/v1/items\` - Create item
- \`DELETE /api/v1/items/:id\` - Delete item

## Development

\`\`\`bash
npm run dev
\`\`\`

## Build & Run

\`\`\`bash
npm run build
npm start
\`\`\`

## Author

{{author}}
`,
      },
    ],
    tests: [
      {
        path: 'tests/items.test.ts',
        content: `import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Fastify from 'fastify';
import { itemRoutes } from '../src/routes/items';

describe('Item Routes', () => {
  const app = Fastify();

  beforeAll(async () => {
    await app.register(itemRoutes, { prefix: '/api/v1' });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/items should return empty array', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/items',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.items).toEqual([]);
  });

  it('POST /api/v1/items should create item', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/items',
      payload: { name: 'Test Item' },
    });

    expect(response.statusCode).toBe(201);
    const body = JSON.parse(response.body);
    expect(body.name).toBe('Test Item');
  });
});
`,
      },
      {
        path: 'vitest.config.ts',
        content: `import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
  },
});
`,
      },
    ],
    docker: [
      {
        path: 'Dockerfile',
        content: `FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./

RUN npm ci --only=production

EXPOSE 3000

USER node

CMD ["npm", "start"]
`,
      },
      {
        path: '.dockerignore',
        content: `node_modules
dist
.git
.gitignore
*.md
tests
`,
      },
    ],
    ci: [
      {
        path: '.github/workflows/ci.yml',
        content: `name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - run: npm ci
      - run: npm run type-check
      - run: npm run build
      - run: npm test

  docker:
    runs-on: ubuntu-latest
    needs: build

    steps:
      - uses: actions/checkout@v4
      - name: Build Docker image
        run: docker build -t {{projectName}} .
`,
      },
    ],
  },
};
