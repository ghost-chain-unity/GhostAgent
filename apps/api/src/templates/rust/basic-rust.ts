import type { Template } from '../types.js';

export const basicRustTemplate: Template = {
  id: 'basic-rust',
  name: 'Basic Rust',
  description: 'Simple Rust project with Cargo',
  language: 'rust',
  framework: 'none',
  version: '1.0.0',
  tags: ['rust', 'minimal', 'starter'],
  files: [
    {
      path: 'Cargo.toml',
      content: `[package]
name = "{{projectName}}"
version = "1.0.0"
edition = "2021"
description = "{{description}}"
authors = ["{{author}}"]

[dependencies]
`,
    },
    {
      path: 'src/main.rs',
      content: `fn main() {
    println!("Hello from {{projectName}}!");
}

pub fn greet(name: &str) -> String {
    format!("Hello, {}!", name)
}

pub fn add(a: i32, b: i32) -> i32 {
    a + b
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_greet() {
        assert_eq!(greet("World"), "Hello, World!");
    }

    #[test]
    fn test_add() {
        assert_eq!(add(2, 3), 5);
    }
}
`,
    },
    {
      path: '.gitignore',
      content: `/target/
Cargo.lock

# IDE
.idea/
.vscode/
*.swp
*.swo

# OS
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
cargo run
\`\`\`

## Build

\`\`\`bash
cargo build --release
\`\`\`

## Test

\`\`\`bash
cargo test
\`\`\`

## Author

{{author}}
`,
      },
    ],
    tests: [
      {
        path: 'tests/integration_test.rs',
        content: `use {{projectName}}::{greet, add};

#[test]
fn test_greet_integration() {
    assert_eq!(greet("Rust"), "Hello, Rust!");
}

#[test]
fn test_add_integration() {
    assert_eq!(add(10, 20), 30);
}
`,
      },
      {
        path: 'src/lib.rs',
        content: `pub fn greet(name: &str) -> String {
    format!("Hello, {}!", name)
}

pub fn add(a: i32, b: i32) -> i32 {
    a + b
}
`,
      },
    ],
    docker: [
      {
        path: 'Dockerfile',
        content: `FROM rust:1.74-alpine AS builder

WORKDIR /app

RUN apk add --no-cache musl-dev

COPY Cargo.toml ./
COPY src ./src

RUN cargo build --release

FROM alpine:latest

COPY --from=builder /app/target/release/{{projectName}} /{{projectName}}

ENTRYPOINT ["/{{projectName}}"]
`,
      },
      {
        path: '.dockerignore',
        content: `target/
.git
.gitignore
*.md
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
      - uses: dtolnay/rust-toolchain@stable

      - name: Build
        run: cargo build --verbose

      - name: Run tests
        run: cargo test --verbose

      - name: Check formatting
        run: cargo fmt -- --check

      - name: Clippy
        run: cargo clippy -- -D warnings
`,
      },
    ],
  },
};
