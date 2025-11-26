import type { Template } from '../types.js';

export const flaskTemplate: Template = {
  id: 'flask',
  name: 'Flask Web App',
  description: 'Flask web application with blueprints and templates',
  language: 'python',
  framework: 'flask',
  version: '1.0.0',
  tags: ['python', 'flask', 'web', 'api'],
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
    "flask>=3.0.0",
    "python-dotenv>=1.0.0",
    "gunicorn>=21.2.0",
]

[project.optional-dependencies]
dev = [
    "pytest>=7.4.0",
    "pytest-flask>=1.2.0",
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
`,
    },
    {
      path: 'src/app/__init__.py',
      content: `"""{{projectName}} - {{description}}"""

import os

from flask import Flask

from app.routes import main, api


def create_app(config=None):
    """Application factory."""
    app = Flask(__name__)
    
    app.config.from_mapping(
        SECRET_KEY=os.environ.get("SECRET_KEY", "dev"),
        DEBUG=os.environ.get("DEBUG", "false").lower() == "true",
    )

    if config:
        app.config.from_mapping(config)

    app.register_blueprint(main.bp)
    app.register_blueprint(api.bp, url_prefix="/api")

    return app
`,
    },
    {
      path: 'src/app/routes/__init__.py',
      content: `"""Route blueprints."""
`,
    },
    {
      path: 'src/app/routes/main.py',
      content: `"""Main routes."""

from flask import Blueprint, render_template

bp = Blueprint("main", __name__)


@bp.route("/")
def index():
    return render_template("index.html", title="{{projectName}}")


@bp.route("/health")
def health():
    return {
        "status": "ok",
    }
`,
    },
    {
      path: 'src/app/routes/api.py',
      content: `"""API routes."""

from datetime import datetime
from uuid import uuid4

from flask import Blueprint, request, jsonify

bp = Blueprint("api", __name__)

items_db = {}


@bp.route("/items", methods=["GET"])
def list_items():
    return jsonify({
        "items": list(items_db.values()),
        "total": len(items_db),
    })


@bp.route("/items/<item_id>", methods=["GET"])
def get_item(item_id):
    if item_id not in items_db:
        return jsonify({"error": "Item not found"}), 404
    return jsonify(items_db[item_id])


@bp.route("/items", methods=["POST"])
def create_item():
    data = request.get_json()
    if not data or "name" not in data:
        return jsonify({"error": "Name is required"}), 400
    
    item_id = str(uuid4())
    item = {
        "id": item_id,
        "name": data["name"],
        "description": data.get("description"),
        "created_at": datetime.utcnow().isoformat(),
    }
    items_db[item_id] = item
    return jsonify(item), 201


@bp.route("/items/<item_id>", methods=["DELETE"])
def delete_item(item_id):
    if item_id not in items_db:
        return jsonify({"error": "Item not found"}), 404
    del items_db[item_id]
    return "", 204
`,
    },
    {
      path: 'src/app/templates/base.html',
      content: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{% block title %}{{projectName}}{% endblock %}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: system-ui, -apple-system, sans-serif;
            line-height: 1.6;
            color: #333;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 2rem;
        }
    </style>
    {% block head %}{% endblock %}
</head>
<body>
    {% block content %}{% endblock %}
</body>
</html>
`,
    },
    {
      path: 'src/app/templates/index.html',
      content: `{% extends "base.html" %}

{% block content %}
<div class="container">
    <h1>{{ title }}</h1>
    <p>{{description}}</p>
</div>
{% endblock %}
`,
    },
    {
      path: 'run.py',
      content: `"""Development server runner."""

import os

from dotenv import load_dotenv

from app import create_app

load_dotenv()

app = create_app()

if __name__ == "__main__":
    app.run(
        host=os.environ.get("HOST", "0.0.0.0"),
        port=int(os.environ.get("PORT", "5000")),
        debug=os.environ.get("DEBUG", "false").lower() == "true",
    )
`,
    },
    {
      path: '.env.example',
      content: `HOST=0.0.0.0
PORT=5000
DEBUG=true
SECRET_KEY=change-me-in-production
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
instance/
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

## API Endpoints

- \`GET /\` - Home page
- \`GET /health\` - Health check
- \`GET /api/items\` - List items
- \`GET /api/items/{id}\` - Get item
- \`POST /api/items\` - Create item
- \`DELETE /api/items/{id}\` - Delete item

## Production

\`\`\`bash
gunicorn "app:create_app()"
\`\`\`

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

from app import create_app


@pytest.fixture
def app():
    app = create_app({"TESTING": True})
    yield app


@pytest.fixture
def client(app):
    return app.test_client()
`,
      },
      {
        path: 'tests/test_routes.py',
        content: `"""Route tests."""


def test_index(client):
    response = client.get("/")
    assert response.status_code == 200


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json["status"] == "ok"


def test_list_items(client):
    response = client.get("/api/items")
    assert response.status_code == 200
    assert "items" in response.json


def test_create_item(client):
    response = client.post(
        "/api/items",
        json={"name": "Test Item"}
    )
    assert response.status_code == 201
    assert response.json["name"] == "Test Item"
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

RUN pip install --no-cache-dir .

EXPOSE 5000

CMD ["gunicorn", "--bind", "0.0.0.0:5000", "app:create_app()"]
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
`,
      },
    ],
  },
};
