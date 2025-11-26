import type { Template } from '../types.js';

export const expressApiTemplate: Template = {
  id: 'express-api',
  name: 'Express REST API',
  description: 'Express.js REST API with structured routing and middleware',
  language: 'javascript',
  framework: 'express',
  version: '1.0.0',
  tags: ['nodejs', 'javascript', 'express', 'api', 'rest'],
  files: [
    {
      path: 'package.json',
      content: `{
  "name": "{{projectName}}",
  "version": "1.0.0",
  "description": "{{description}}",
  "main": "src/index.js",
  "type": "module",
  "scripts": {
    "start": "node src/index.js",
    "dev": "node --watch src/index.js"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "express": "^4.18.2",
    "helmet": "^7.1.0",
    "morgan": "^1.10.0"
  },
  "keywords": ["express", "api", "rest"],
  "author": "{{author}}",
  "license": "MIT"
}`,
    },
    {
      path: 'src/index.js',
      content: `import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { healthRouter } from './routes/health.js';
import { apiRouter } from './routes/api.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());

app.use('/health', healthRouter);
app.use('/api', apiRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(\`{{projectName}} listening on port \${PORT}\`);
});
`,
    },
    {
      path: 'src/routes/health.js',
      content: `import { Router } from 'express';

export const healthRouter = Router();

healthRouter.get('/', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});
`,
    },
    {
      path: 'src/routes/api.js',
      content: `import { Router } from 'express';

export const apiRouter = Router();

apiRouter.get('/', (req, res) => {
  res.json({
    message: 'Welcome to {{projectName}} API',
    version: '1.0.0',
  });
});

apiRouter.get('/items', (req, res) => {
  res.json({
    items: [],
    total: 0,
  });
});

apiRouter.post('/items', (req, res) => {
  const item = req.body;
  res.status(201).json({
    message: 'Item created',
    item,
  });
});
`,
    },
    {
      path: 'src/middleware/errorHandler.js',
      content: `export function errorHandler(err, req, res, next) {
  console.error(err.stack);

  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal Server Error',
      status: err.status || 500,
    },
  });
}
`,
    },
    {
      path: '.env.example',
      content: `PORT=3000
NODE_ENV=development
`,
    },
    {
      path: '.gitignore',
      content: `node_modules/
.env
.env.local
*.log
.DS_Store
dist/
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
- \`GET /api\` - API info
- \`GET /api/items\` - List items
- \`POST /api/items\` - Create item

## Author

{{author}}
`,
      },
    ],
    tests: [
      {
        path: 'tests/api.test.js',
        content: `import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import { apiRouter } from '../src/routes/api.js';

const app = express();
app.use(express.json());
app.use('/api', apiRouter);

describe('API Routes', () => {
  it('GET /api should return welcome message', async () => {
    const res = await request(app).get('/api');
    expect(res.status).toBe(200);
    expect(res.body.message).toContain('Welcome');
  });

  it('GET /api/items should return empty array', async () => {
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
  });

  it('POST /api/items should create item', async () => {
    const res = await request(app)
      .post('/api/items')
      .send({ name: 'Test Item' });
    expect(res.status).toBe(201);
  });
});
`,
      },
      {
        path: 'vitest.config.js',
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
        content: `FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

USER node

CMD ["npm", "start"]
`,
      },
      {
        path: '.dockerignore',
        content: `node_modules
npm-debug.log
.git
.gitignore
.env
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
