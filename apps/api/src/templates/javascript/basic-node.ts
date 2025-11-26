import type { Template } from '../types.js';

export const basicNodeTemplate: Template = {
  id: 'basic-node',
  name: 'Basic Node.js',
  description: 'Minimal Node.js project with ES modules support',
  language: 'javascript',
  framework: 'none',
  version: '1.0.0',
  tags: ['nodejs', 'javascript', 'minimal', 'starter'],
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
  "keywords": [],
  "author": "{{author}}",
  "license": "MIT"
}`,
    },
    {
      path: 'src/index.js',
      content: `console.log('Hello from {{projectName}}!');

function main() {
  console.log('Application started');
}

main();
`,
    },
    {
      path: '.gitignore',
      content: `node_modules/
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
npm start
\`\`\`

## Development

\`\`\`bash
npm run dev
\`\`\`

## Author

{{author}}
`,
      },
    ],
    tests: [
      {
        path: 'tests/index.test.js',
        content: `import { describe, it, expect } from 'vitest';

describe('{{projectName}}', () => {
  it('should work', () => {
    expect(true).toBe(true);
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
`,
      },
    ],
  },
};
