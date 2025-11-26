import type { Template } from '../types.js';

export const ginApiTemplate: Template = {
  id: 'gin-api',
  name: 'Gin REST API',
  description: 'High-performance Gin REST API with structured routing',
  language: 'go',
  framework: 'gin',
  version: '1.0.0',
  tags: ['go', 'golang', 'gin', 'api', 'rest'],
  files: [
    {
      path: 'go.mod',
      content: `module {{projectName}}

go 1.21

require github.com/gin-gonic/gin v1.9.1
`,
    },
    {
      path: 'main.go',
      content: `package main

import (
	"log"
	"os"

	"{{projectName}}/handlers"
	"{{projectName}}/middleware"

	"github.com/gin-gonic/gin"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	r := gin.Default()

	r.Use(middleware.CORS())

	r.GET("/health", handlers.Health)

	api := r.Group("/api/v1")
	{
		api.GET("/items", handlers.ListItems)
		api.GET("/items/:id", handlers.GetItem)
		api.POST("/items", handlers.CreateItem)
		api.DELETE("/items/:id", handlers.DeleteItem)
	}

	log.Printf("{{projectName}} starting on port %s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatal(err)
	}
}
`,
    },
    {
      path: 'handlers/health.go',
      content: `package handlers

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

func Health(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"status":    "ok",
		"timestamp": time.Now().UTC().Format(time.RFC3339),
	})
}
`,
    },
    {
      path: 'handlers/items.go',
      content: `package handlers

import (
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"{{projectName}}/models"
)

var (
	items = make(map[string]*models.Item)
	mu    sync.RWMutex
)

func ListItems(c *gin.Context) {
	mu.RLock()
	defer mu.RUnlock()

	list := make([]*models.Item, 0, len(items))
	for _, item := range items {
		list = append(list, item)
	}

	c.JSON(http.StatusOK, gin.H{
		"items": list,
		"total": len(list),
	})
}

func GetItem(c *gin.Context) {
	id := c.Param("id")

	mu.RLock()
	item, exists := items[id]
	mu.RUnlock()

	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "Item not found"})
		return
	}

	c.JSON(http.StatusOK, item)
}

func CreateItem(c *gin.Context) {
	var input models.CreateItemInput
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	item := &models.Item{
		ID:          uuid.New().String(),
		Name:        input.Name,
		Description: input.Description,
		CreatedAt:   time.Now().UTC(),
	}

	mu.Lock()
	items[item.ID] = item
	mu.Unlock()

	c.JSON(http.StatusCreated, item)
}

func DeleteItem(c *gin.Context) {
	id := c.Param("id")

	mu.Lock()
	defer mu.Unlock()

	if _, exists := items[id]; !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "Item not found"})
		return
	}

	delete(items, id)
	c.Status(http.StatusNoContent)
}
`,
    },
    {
      path: 'models/item.go',
      content: `package models

import "time"

type Item struct {
	ID          string    \`json:"id"\`
	Name        string    \`json:"name"\`
	Description string    \`json:"description,omitempty"\`
	CreatedAt   time.Time \`json:"created_at"\`
}

type CreateItemInput struct {
	Name        string \`json:"name" binding:"required,min=1,max=100"\`
	Description string \`json:"description" binding:"max=500"\`
}
`,
    },
    {
      path: 'middleware/cors.go',
      content: `package middleware

import (
	"github.com/gin-gonic/gin"
)

func CORS() gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "*")
		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, DELETE")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	}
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

# Environment
.env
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
go mod tidy
go run main.go
\`\`\`

## API Endpoints

- \`GET /health\` - Health check
- \`GET /api/v1/items\` - List items
- \`GET /api/v1/items/:id\` - Get item
- \`POST /api/v1/items\` - Create item
- \`DELETE /api/v1/items/:id\` - Delete item

## Build

\`\`\`bash
go build -o bin/{{projectName}} main.go
\`\`\`

## Author

{{author}}
`,
      },
    ],
    tests: [
      {
        path: 'handlers/items_test.go',
        content: `package handlers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

func setupRouter() *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.GET("/api/v1/items", ListItems)
	r.POST("/api/v1/items", CreateItem)
	return r
}

func TestListItems(t *testing.T) {
	r := setupRouter()

	req, _ := http.NewRequest("GET", "/api/v1/items", nil)
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("Expected status %d, got %d", http.StatusOK, w.Code)
	}
}

func TestCreateItem(t *testing.T) {
	r := setupRouter()

	body, _ := json.Marshal(map[string]string{"name": "Test Item"})
	req, _ := http.NewRequest("POST", "/api/v1/items", bytes.NewBuffer(body))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Errorf("Expected status %d, got %d", http.StatusCreated, w.Code)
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

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /{{projectName}} main.go

FROM alpine:latest

COPY --from=builder /{{projectName}} /{{projectName}}

EXPOSE 8080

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
