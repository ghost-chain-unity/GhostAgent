import type { Template } from '../types.js';

export const basicGoTemplate: Template = {
  id: 'basic-go',
  name: 'Basic Go',
  description: 'Simple Go project with modules',
  language: 'go',
  framework: 'none',
  version: '1.0.0',
  tags: ['go', 'golang', 'minimal', 'starter'],
  files: [
    {
      path: 'go.mod',
      content: `module {{projectName}}

go 1.21
`,
    },
    {
      path: 'main.go',
      content: `package main

import "fmt"

func main() {
	fmt.Println("Hello from {{projectName}}!")
}

func Greet(name string) string {
	return fmt.Sprintf("Hello, %s!", name)
}

func Add(a, b int) int {
	return a + b
}
`,
    },
    {
      path: '.gitignore',
      content: `# Binaries
*.exe
*.exe~
*.dll
*.so
*.dylib

# Test binary
*.test

# Output
/bin/
/dist/

# Go workspace
go.work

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
go run main.go
\`\`\`

## Build

\`\`\`bash
go build -o bin/{{projectName}} main.go
\`\`\`

## Test

\`\`\`bash
go test ./...
\`\`\`

## Author

{{author}}
`,
      },
    ],
    tests: [
      {
        path: 'main_test.go',
        content: `package main

import "testing"

func TestGreet(t *testing.T) {
	result := Greet("World")
	expected := "Hello, World!"
	
	if result != expected {
		t.Errorf("Greet(\"World\") = %s; want %s", result, expected)
	}
}

func TestAdd(t *testing.T) {
	result := Add(2, 3)
	expected := 5
	
	if result != expected {
		t.Errorf("Add(2, 3) = %d; want %d", result, expected)
	}
}
`,
      },
    ],
    docker: [
      {
        path: 'Dockerfile',
        content: `FROM golang:1.21-alpine AS builder

WORKDIR /app

COPY go.mod ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /{{projectName}} main.go

FROM alpine:latest

COPY --from=builder /{{projectName}} /{{projectName}}

ENTRYPOINT ["/{{projectName}}"]
`,
      },
      {
        path: '.dockerignore',
        content: `bin/
dist/
*.exe
*.test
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
      - uses: actions/setup-go@v5
        with:
          go-version: '1.21'

      - name: Build
        run: go build -v ./...

      - name: Test
        run: go test -v ./...
`,
      },
    ],
  },
};
