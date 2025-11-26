import type { Template } from '../types.js';

export const basicPythonTemplate: Template = {
  id: 'basic-python',
  name: 'Basic Python',
  description: 'Simple Python project with modern tooling (pyproject.toml)',
  language: 'python',
  framework: 'none',
  version: '1.0.0',
  tags: ['python', 'minimal', 'starter'],
  files: [
    {
      path: 'pyproject.toml',
      content: `[project]
name = "{{projectName}}"
version = "1.0.0"
description = "{{description}}"
authors = [{ name = "{{author}}" }]
requires-python = ">=3.11"
dependencies = []

[project.optional-dependencies]
dev = [
    "pytest>=7.4.0",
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
      path: 'src/{{projectName}}/__init__.py',
      content: `"""{{projectName}} - {{description}}"""

__version__ = "1.0.0"
`,
    },
    {
      path: 'src/{{projectName}}/main.py',
      content: `"""Main module for {{projectName}}."""


def greet(name: str) -> str:
    """Return a greeting message."""
    return f"Hello, {name}!"


def main() -> None:
    """Entry point for the application."""
    print(greet("World"))


if __name__ == "__main__":
    main()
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
develop-eggs/
dist/
downloads/
eggs/
.eggs/
lib/
lib64/
parts/
sdist/
var/
wheels/
*.egg-info/
.installed.cfg
*.egg
.env
.venv
venv/
ENV/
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

## Installation

\`\`\`bash
pip install -e .
\`\`\`

## Development

\`\`\`bash
pip install -e ".[dev]"
\`\`\`

## Usage

\`\`\`python
from {{projectName}}.main import greet

print(greet("World"))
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
        path: 'tests/test_main.py',
        content: `"""Tests for the main module."""

import pytest
from {{projectName}}.main import greet


def test_greet():
    """Test greet function returns correct message."""
    assert greet("World") == "Hello, World!"


def test_greet_custom_name():
    """Test greet function with custom name."""
    assert greet("Python") == "Hello, Python!"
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

CMD ["python", "-m", "{{projectName}}.main"]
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
        run: |
          pip install -e ".[dev]"

      - name: Lint with ruff
        run: ruff check src tests

      - name: Run tests
        run: pytest
`,
      },
    ],
  },
};
