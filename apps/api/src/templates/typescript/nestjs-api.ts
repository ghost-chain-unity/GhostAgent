import type { Template } from '../types.js';

export const nestjsApiTemplate: Template = {
  id: 'nestjs-api',
  name: 'NestJS Application',
  description: 'Enterprise-ready NestJS API with modules, services, and controllers',
  language: 'typescript',
  framework: 'nestjs',
  version: '1.0.0',
  tags: ['typescript', 'nestjs', 'api', 'enterprise', 'dependency-injection'],
  files: [
    {
      path: 'package.json',
      content: `{
  "name": "{{projectName}}",
  "version": "1.0.0",
  "description": "{{description}}",
  "private": true,
  "scripts": {
    "build": "nest build",
    "start": "nest start",
    "dev": "nest start --watch",
    "start:prod": "node dist/main"
  },
  "dependencies": {
    "@nestjs/common": "^10.3.0",
    "@nestjs/core": "^10.3.0",
    "@nestjs/platform-express": "^10.3.0",
    "class-transformer": "^0.5.1",
    "class-validator": "^0.14.0",
    "reflect-metadata": "^0.1.14",
    "rxjs": "^7.8.1"
  },
  "devDependencies": {
    "@nestjs/cli": "^10.2.1",
    "@types/node": "^20.10.0",
    "typescript": "^5.3.0"
  },
  "author": "{{author}}",
  "license": "MIT"
}`,
    },
    {
      path: 'tsconfig.json',
      content: `{
  "compilerOptions": {
    "module": "commonjs",
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2021",
    "sourceMap": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "incremental": true,
    "skipLibCheck": true,
    "strictNullChecks": true,
    "noImplicitAny": true,
    "strictBindCallApply": true,
    "forceConsistentCasingInFileNames": true,
    "noFallthroughCasesInSwitch": true
  }
}`,
    },
    {
      path: 'nest-cli.json',
      content: `{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true
  }
}`,
    },
    {
      path: 'src/main.ts',
      content: `import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
  }));

  app.enableCors();

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(\`{{projectName}} running on port \${port}\`);
}

bootstrap();
`,
    },
    {
      path: 'src/app.module.ts',
      content: `import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ItemsModule } from './items/items.module';

@Module({
  imports: [ItemsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
`,
    },
    {
      path: 'src/app.controller.ts',
      content: `import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): { message: string } {
    return { message: this.appService.getHello() };
  }

  @Get('health')
  getHealth(): { status: string; timestamp: string } {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
`,
    },
    {
      path: 'src/app.service.ts',
      content: `import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Welcome to {{projectName}}!';
  }
}
`,
    },
    {
      path: 'src/items/items.module.ts',
      content: `import { Module } from '@nestjs/common';
import { ItemsController } from './items.controller';
import { ItemsService } from './items.service';

@Module({
  controllers: [ItemsController],
  providers: [ItemsService],
})
export class ItemsModule {}
`,
    },
    {
      path: 'src/items/items.controller.ts',
      content: `import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  NotFoundException,
} from '@nestjs/common';
import { ItemsService } from './items.service';
import { CreateItemDto } from './dto/create-item.dto';
import { Item } from './entities/item.entity';

@Controller('items')
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Get()
  findAll(): { items: Item[]; total: number } {
    const items = this.itemsService.findAll();
    return { items, total: items.length };
  }

  @Get(':id')
  findOne(@Param('id') id: string): Item {
    const item = this.itemsService.findOne(id);
    if (!item) {
      throw new NotFoundException(\`Item \${id} not found\`);
    }
    return item;
  }

  @Post()
  create(@Body() createItemDto: CreateItemDto): Item {
    return this.itemsService.create(createItemDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string): void {
    const item = this.itemsService.findOne(id);
    if (!item) {
      throw new NotFoundException(\`Item \${id} not found\`);
    }
    this.itemsService.remove(id);
  }
}
`,
    },
    {
      path: 'src/items/items.service.ts',
      content: `import { Injectable } from '@nestjs/common';
import { CreateItemDto } from './dto/create-item.dto';
import { Item } from './entities/item.entity';

@Injectable()
export class ItemsService {
  private items: Item[] = [];

  findAll(): Item[] {
    return this.items;
  }

  findOne(id: string): Item | undefined {
    return this.items.find(item => item.id === id);
  }

  create(createItemDto: CreateItemDto): Item {
    const item: Item = {
      id: crypto.randomUUID(),
      ...createItemDto,
      createdAt: new Date(),
    };
    this.items.push(item);
    return item;
  }

  remove(id: string): void {
    const index = this.items.findIndex(item => item.id === id);
    if (index !== -1) {
      this.items.splice(index, 1);
    }
  }
}
`,
    },
    {
      path: 'src/items/dto/create-item.dto.ts',
      content: `import { IsString, IsOptional, MaxLength, MinLength } from 'class-validator';

export class CreateItemDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;
}
`,
    },
    {
      path: 'src/items/entities/item.entity.ts',
      content: `export class Item {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
}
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
npm run dev
\`\`\`

## API Endpoints

- \`GET /\` - Welcome message
- \`GET /health\` - Health check
- \`GET /items\` - List all items
- \`GET /items/:id\` - Get item by ID
- \`POST /items\` - Create item
- \`DELETE /items/:id\` - Delete item

## Project Structure

\`\`\`
src/
├── main.ts           # Application entry
├── app.module.ts     # Root module
├── app.controller.ts # Root controller
├── app.service.ts    # Root service
└── items/            # Items feature module
    ├── items.module.ts
    ├── items.controller.ts
    ├── items.service.ts
    ├── dto/
    │   └── create-item.dto.ts
    └── entities/
        └── item.entity.ts
\`\`\`

## Author

{{author}}
`,
      },
    ],
    tests: [
      {
        path: 'test/app.e2e-spec.ts',
        content: `import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect((res) => {
        expect(res.body.message).toBeDefined();
      });
  });

  it('/health (GET)', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('ok');
      });
  });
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

CMD ["npm", "run", "start:prod"]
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
      - run: npm run build
      - run: npm test
`,
      },
    ],
  },
};
