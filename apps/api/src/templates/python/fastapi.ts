import type { Template } from '../types.js';

export const fastapiTemplate: Template = {
  id: 'fastapi',
  name: 'FastAPI REST API',
  description: 'Modern, high-performance FastAPI REST API with async support',
  language: 'python',
  framework: 'fastapi',
  version: '1.0.0',
  tags: ['python', 'fastapi', 'api', 'rest', 'async'],
  files: [
    {
      path: 'pyproject.toml',
      content: `[project]
name = "{{projectName}}"
version = "1.0.0"
description = "{{description}}"
authors = [{ name = "{{author}}" }]
requires-python = ">=3.11"
dependencies = [
    "fastapi>=0.104.0",
    "uvicorn[standard]>=0.24.0",
    "pydantic>=2.5.0",
    "python-dotenv>=1.0.0",
]

[project.optional-dependencies]
dev = [
    "pytest>=7.4.0",
    "pytest-asyncio>=0.21.0",
    "httpx>=0.25.0",
    "ruff>=0.1.0",
]

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[tool.ruff]
line-length = 88
target-version = "py311"

[tool.pytest.ini_options]
testpaths = ["tests"]
asyncio_mode = "auto"
`,
    },
    {
      path: 'src/app/__init__.py',
      content: `"""{{projectName}} - {{description}}"""
`,
    },
    {
      path: 'src/app/main.py',
      content: `"""FastAPI application entry point."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import health, items


@asynccontextmanager
async def lifespan(app: FastAPI):
    print(f"Starting {{projectName}}...")
    yield
    print("Shutting down...")


app = FastAPI(
    title="{{projectName}}",
    description="{{description}}",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(items.router, prefix="/api/v1")


@app.get("/")
async def root():
    return {"message": "Welcome to {{projectName}}"}
`,
    },
    {
      path: 'src/app/routers/__init__.py',
      content: `"""API routers."""
`,
    },
    {
      path: 'src/app/routers/health.py',
      content: `"""Health check router."""

from datetime import datetime

from fastapi import APIRouter

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check():
    return {
        "status": "ok",
        "timestamp": datetime.utcnow().isoformat(),
    }
`,
    },
    {
      path: 'src/app/routers/items.py',
      content: `"""Items router with CRUD operations."""

from datetime import datetime
from uuid import uuid4

from fastapi import APIRouter, HTTPException

from app.schemas.item import Item, CreateItem, ItemList

router = APIRouter(prefix="/items", tags=["items"])

items_db: dict[str, Item] = {}


@router.get("", response_model=ItemList)
async def list_items():
    return ItemList(items=list(items_db.values()), total=len(items_db))


@router.get("/{item_id}", response_model=Item)
async def get_item(item_id: str):
    if item_id not in items_db:
        raise HTTPException(status_code=404, detail="Item not found")
    return items_db[item_id]


@router.post("", response_model=Item, status_code=201)
async def create_item(item: CreateItem):
    item_id = str(uuid4())
    new_item = Item(
        id=item_id,
        name=item.name,
        description=item.description,
        created_at=datetime.utcnow(),
    )
    items_db[item_id] = new_item
    return new_item


@router.delete("/{item_id}", status_code=204)
async def delete_item(item_id: str):
    if item_id not in items_db:
        raise HTTPException(status_code=404, detail="Item not found")
    del items_db[item_id]
`,
    },
    {
      path: 'src/app/schemas/__init__.py',
      content: `"""Pydantic schemas."""
`,
    },
    {
      path: 'src/app/schemas/item.py',
      content: `"""Item schemas."""

from datetime import datetime

from pydantic import BaseModel, Field


class CreateItem(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: str | None = Field(None, max_length=500)


class Item(BaseModel):
    id: str
    name: str
    description: str | None = None
    created_at: datetime


class ItemList(BaseModel):
    items: list[Item]
    total: int
`,
    },
    {
      path: '.env.example',
      content: `HOST=0.0.0.0
PORT=8000
DEBUG=false
`,
    },
    {
      path: 'run.py',
      content: `"""Development server runner."""

import os

import uvicorn
from dotenv import load_dotenv

load_dotenv()

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "8000")),
        reload=os.getenv("DEBUG", "false").lower() == "true",
    )
`,
    },
    {
      path: '.gitignore',
      content: `__pycache__/
*.py[cod]
*$py.class
*.so
.Python
build/
dist/
*.egg-info/
.env
.venv
venv/
.pytest_cache/
.ruff_cache/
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
pip install -e ".[dev]"
cp .env.example .env
python run.py
\`\`\`

## API Documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Endpoints

- \`GET /\` - Welcome message
- \`GET /health\` - Health check
- \`GET /api/v1/items\` - List items
- \`GET /api/v1/items/{id}\` - Get item
- \`POST /api/v1/items\` - Create item
- \`DELETE /api/v1/items/{id}\` - Delete item

## Author

{{author}}
`,
      },
    ],
    tests: [
      {
        path: 'tests/__init__.py',
        content: `"""Tests for {{projectName}}."""
`,
      },
      {
        path: 'tests/conftest.py',
        content: `"""Test fixtures."""

import pytest
from httpx import AsyncClient, ASGITransport

from app.main import app


@pytest.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as ac:
        yield ac
`,
      },
      {
        path: 'tests/test_api.py',
        content: `"""API tests."""

import pytest


async def test_root(client):
    response = await client.get("/")
    assert response.status_code == 200
    assert "message" in response.json()


async def test_health(client):
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


async def test_create_item(client):
    response = await client.post(
        "/api/v1/items",
        json={"name": "Test Item"}
    )
    assert response.status_code == 201
    assert response.json()["name"] == "Test Item"


async def test_list_items(client):
    response = await client.get("/api/v1/items")
    assert response.status_code == 200
    assert "items" in response.json()
`,
      },
    ],
    docker: [
      {
        path: 'Dockerfile',
        content: `FROM python:3.11-slim

WORKDIR /app

COPY pyproject.toml .
COPY src ./src
COPY run.py .

RUN pip install --no-cache-dir .

EXPOSE 8000

CMD ["python", "run.py"]
`,
      },
      {
        path: '.dockerignore',
        content: `__pycache__
*.pyc
*.pyo
.git
.gitignore
*.md
tests
.venv
venv
.pytest_cache
.ruff_cache
.env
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
  test:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'

      - name: Install dependencies
        run: pip install -e ".[dev]"

      - name: Lint with ruff
        run: ruff check src tests

      - name: Run tests
        run: pytest

  docker:
    runs-on: ubuntu-latest
    needs: test

    steps:
      - uses: actions/checkout@v4
      - name: Build Docker image
        run: docker build -t {{projectName}} .
`,
      },
    ],
  },
};
