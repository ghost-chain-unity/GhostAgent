import type { Template } from '../types.js';

export const typescriptLibTemplate: Template = {
  id: 'typescript-lib',
  name: 'TypeScript Library',
  description: 'TypeScript library with build configuration and type declarations',
  language: 'typescript',
  framework: 'none',
  version: '1.0.0',
  tags: ['typescript', 'library', 'npm', 'esm'],
  files: [
    {
      path: 'package.json',
      content: `{
  "name": "{{projectName}}",
  "version": "1.0.0",
  "description": "{{description}}",
  "main": "dist/index.js",
  "module": "dist/index.mjs",
  "types": "dist/index.d.ts",
  "type": "module",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.mjs",
      "require": "./dist/index.js"
    }
  },
  "files": ["dist"],
  "scripts": {
    "build": "tsup",
    "dev": "tsup --watch",
    "type-check": "tsc --noEmit",
    "prepublishOnly": "npm run build"
  },
  "devDependencies": {
    "tsup": "^8.0.1",
    "typescript": "^5.3.0"
  },
  "keywords": [],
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
    "declaration": true,
    "declarationMap": true,
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist", "tests"]
}`,
    },
    {
      path: 'tsup.config.ts',
      content: `import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  clean: true,
  sourcemap: true,
});
`,
    },
    {
      path: 'src/index.ts',
      content: `export function greet(name: string): string {
  return \`Hello, \${name}!\`;
}

export function add(a: number, b: number): number {
  return a + b;
}

export interface Config {
  name: string;
  version: string;
  debug?: boolean;
}

export class Library {
  private config: Config;

  constructor(config: Config) {
    this.config = config;
  }

  getName(): string {
    return this.config.name;
  }

  getVersion(): string {
    return this.config.version;
  }
}
`,
    },
    {
      path: '.gitignore',
      content: `node_modules/
dist/
.env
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

## Installation

\`\`\`bash
npm install {{projectName}}
\`\`\`

## Usage

\`\`\`typescript
import { greet, Library } from '{{projectName}}';

console.log(greet('World'));

const lib = new Library({ name: '{{projectName}}', version: '1.0.0' });
console.log(lib.getName());
\`\`\`

## Development

\`\`\`bash
npm install
npm run dev
\`\`\`

## Build

\`\`\`bash
npm run build
\`\`\`

## Author

{{author}}
`,
      },
    ],
    tests: [
      {
        path: 'tests/index.test.ts',
        content: `import { describe, it, expect } from 'vitest';
import { greet, add, Library } from '../src/index';

describe('greet', () => {
  it('should greet with name', () => {
    expect(greet('World')).toBe('Hello, World!');
  });
});

describe('add', () => {
  it('should add two numbers', () => {
    expect(add(1, 2)).toBe(3);
  });
});

describe('Library', () => {
  it('should return name', () => {
    const lib = new Library({ name: 'test', version: '1.0.0' });
    expect(lib.getName()).toBe('test');
  });

  it('should return version', () => {
    const lib = new Library({ name: 'test', version: '1.0.0' });
    expect(lib.getVersion()).toBe('1.0.0');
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

USER node

CMD ["node", "dist/index.js"]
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
`,
      },
      {
        path: '.github/workflows/release.yml',
        content: `name: Release

on:
  push:
    tags:
      - 'v*'

jobs:
  publish:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          registry-url: 'https://registry.npmjs.org'

      - run: npm ci
      - run: npm run build
      - run: npm publish
        env:
          NODE_AUTH_TOKEN: \${{ secrets.NPM_TOKEN }}
`,
      },
    ],
  },
};
