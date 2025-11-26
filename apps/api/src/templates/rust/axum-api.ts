import type { Template } from '../types.js';

export const axumApiTemplate: Template = {
  id: 'axum-api',
  name: 'Axum REST API',
  description: 'Async Axum REST API with Tower middleware',
  language: 'rust',
  framework: 'axum',
  version: '1.0.0',
  tags: ['rust', 'axum', 'api', 'rest', 'async'],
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
axum = "0.7"
tokio = { version = "1", features = ["full"] }
tower = "0.4"
tower-http = { version = "0.5", features = ["cors", "trace"] }
serde = { version = "1", features = ["derive"] }
serde_json = "1"
uuid = { version = "1", features = ["v4", "serde"] }
chrono = { version = "0.4", features = ["serde"] }
tracing = "0.1"
tracing-subscriber = { version = "0.3", features = ["env-filter"] }

[dev-dependencies]
axum-test = "14"
`,
    },
    {
      path: 'src/main.rs',
      content: `use std::net::SocketAddr;
use std::sync::Arc;

use axum::{routing::get, Router};
use tokio::sync::RwLock;
use tower_http::cors::CorsLayer;
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

mod handlers;
mod models;
mod state;

use state::AppState;

#[tokio::main]
async fn main() {
    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::new(
            std::env::var("RUST_LOG").unwrap_or_else(|_| "info".into()),
        ))
        .with(tracing_subscriber::fmt::layer())
        .init();

    let state = Arc::new(RwLock::new(AppState::new()));

    let app = Router::new()
        .route("/health", get(handlers::health))
        .nest("/api/v1", handlers::items_router())
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let port: u16 = std::env::var("PORT")
        .unwrap_or_else(|_| "3000".to_string())
        .parse()
        .unwrap();

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    tracing::info!("{{projectName}} listening on {}", addr);

    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
`,
    },
    {
      path: 'src/state.rs',
      content: `use std::collections::HashMap;

use crate::models::Item;

pub struct AppState {
    pub items: HashMap<String, Item>,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            items: HashMap::new(),
        }
    }
}

impl Default for AppState {
    fn default() -> Self {
        Self::new()
    }
}
`,
    },
    {
      path: 'src/models.rs',
      content: `use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Item {
    pub id: Uuid,
    pub name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct CreateItem {
    pub name: String,
    pub description: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct ItemList {
    pub items: Vec<Item>,
    pub total: usize,
}

#[derive(Debug, Serialize)]
pub struct HealthResponse {
    pub status: String,
    pub timestamp: DateTime<Utc>,
}

#[derive(Debug, Serialize)]
pub struct ErrorResponse {
    pub error: String,
}
`,
    },
    {
      path: 'src/handlers.rs',
      content: `use std::sync::Arc;

use axum::{
    extract::{Path, State},
    http::StatusCode,
    routing::{delete, get, post},
    Json, Router,
};
use chrono::Utc;
use tokio::sync::RwLock;
use uuid::Uuid;

use crate::models::{CreateItem, ErrorResponse, HealthResponse, Item, ItemList};
use crate::state::AppState;

type SharedState = Arc<RwLock<AppState>>;

pub async fn health() -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok".to_string(),
        timestamp: Utc::now(),
    })
}

pub fn items_router() -> Router<SharedState> {
    Router::new()
        .route("/items", get(list_items).post(create_item))
        .route("/items/:id", get(get_item).delete(delete_item))
}

async fn list_items(State(state): State<SharedState>) -> Json<ItemList> {
    let state = state.read().await;
    let items: Vec<Item> = state.items.values().cloned().collect();
    let total = items.len();

    Json(ItemList { items, total })
}

async fn get_item(
    State(state): State<SharedState>,
    Path(id): Path<Uuid>,
) -> Result<Json<Item>, (StatusCode, Json<ErrorResponse>)> {
    let state = state.read().await;

    state
        .items
        .get(&id.to_string())
        .cloned()
        .map(Json)
        .ok_or((
            StatusCode::NOT_FOUND,
            Json(ErrorResponse {
                error: "Item not found".to_string(),
            }),
        ))
}

async fn create_item(
    State(state): State<SharedState>,
    Json(input): Json<CreateItem>,
) -> (StatusCode, Json<Item>) {
    let item = Item {
        id: Uuid::new_v4(),
        name: input.name,
        description: input.description,
        created_at: Utc::now(),
    };

    let mut state = state.write().await;
    state.items.insert(item.id.to_string(), item.clone());

    (StatusCode::CREATED, Json(item))
}

async fn delete_item(
    State(state): State<SharedState>,
    Path(id): Path<Uuid>,
) -> Result<StatusCode, (StatusCode, Json<ErrorResponse>)> {
    let mut state = state.write().await;

    if state.items.remove(&id.to_string()).is_some() {
        Ok(StatusCode::NO_CONTENT)
    } else {
        Err((
            StatusCode::NOT_FOUND,
            Json(ErrorResponse {
                error: "Item not found".to_string(),
            }),
        ))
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
cargo run
\`\`\`

## API Endpoints

- \`GET /health\` - Health check
- \`GET /api/v1/items\` - List items
- \`GET /api/v1/items/:id\` - Get item
- \`POST /api/v1/items\` - Create item
- \`DELETE /api/v1/items/:id\` - Delete item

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
        path: 'tests/api_test.rs',
        content: `use axum::{routing::get, Router};
use axum_test::TestServer;
use std::sync::Arc;
use tokio::sync::RwLock;

use {{projectName}}::handlers::{health, items_router};
use {{projectName}}::state::AppState;

async fn setup() -> TestServer {
    let state = Arc::new(RwLock::new(AppState::new()));

    let app = Router::new()
        .route("/health", get(health))
        .nest("/api/v1", items_router())
        .with_state(state);

    TestServer::new(app).unwrap()
}

#[tokio::test]
async fn test_health() {
    let server = setup().await;
    let response = server.get("/health").await;
    response.assert_status_ok();
}

#[tokio::test]
async fn test_list_items() {
    let server = setup().await;
    let response = server.get("/api/v1/items").await;
    response.assert_status_ok();
}

#[tokio::test]
async fn test_create_item() {
    let server = setup().await;
    let response = server
        .post("/api/v1/items")
        .json(&serde_json::json!({"name": "Test Item"}))
        .await;
    response.assert_status(axum::http::StatusCode::CREATED);
}
`,
      },
      {
        path: 'src/lib.rs',
        content: `pub mod handlers;
pub mod models;
pub mod state;
`,
      },
    ],
    docker: [
      {
        path: 'Dockerfile',
        content: `FROM rust:1.74-alpine AS builder

WORKDIR /app

RUN apk add --no-cache musl-dev

COPY Cargo.toml Cargo.lock ./
RUN mkdir src && echo "fn main() {}" > src/main.rs
RUN cargo build --release
RUN rm -rf src

COPY src ./src
RUN touch src/main.rs
RUN cargo build --release

FROM alpine:latest

COPY --from=builder /app/target/release/{{projectName}} /{{projectName}}

EXPOSE 3000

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
