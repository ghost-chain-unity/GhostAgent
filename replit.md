# LLM Web Builder - Monorepo

## Overview
This project is a full-stack monorepo application designed to build web projects using Large Language Models (LLMs). Its primary purpose is to leverage AI for web project generation, offering a sophisticated and efficient development workflow. The project aims to provide a premium design system and robust architecture for scalable web development.

## User Preferences
- I prefer detailed explanations.
- Ask before making major changes.
- I want iterative development.
- Do not make changes to the file `GHOST_AGENT_ROADMAP.md`.

## Phase Completion Checklist
- ✅ **Phase 1.1**: Development Environment Enhancement - 5 development scripts (dev:all, dev:api, dev:studio, dev:sandbox, setup), comprehensive .env files, environment validation (env-check.js), first-time setup automation (setup.js), Docker infrastructure (docker-compose.yml with dev/prod variants), and multi-stage Dockerfiles for API, Studio, and Sandbox services. Full database initialization script (init-db.sql) with audit logging. COMPLETED
- ✅ **Phase 1.2**: Code Quality & Standards - TypeScript migration, ESLint/Prettier configuration, JSDoc documentation (docs/CODE_DOCUMENTATION.md), Husky pre-commit hooks, conventional commits. COMPLETED
- ✅ **Phase 1.3**: Testing Infrastructure - Vitest with V8 coverage (70% target), Playwright E2E testing (Chrome/Firefox/Safari), test examples, GitHub Actions CI/CD workflows. COMPLETED
- ✅ **Phase 1.4**: Deployment Pipeline - COMPLETE TypeScript Migration. All 30+ UI components fully typed with proper React.forwardRef generics, HTML element references, and custom prop interfaces (Alert, Badge, Button, Card, CodeBlock, Dialog, Dropdown, IconButton, Input, Pagination, Select, Sidebar, Tabs, Textarea, Tooltip, etc.). ThemeProvider typed. Production build 100% successful. vercel.json, railway.toml configured. GitHub Actions CI/CD workflows complete. Comprehensive DEPLOYMENT.md guide. All ADR-009 requirements met. COMPLETED ✅
- ✅ **Phase 0.6**: Custom Scrollbar - Neobrutalist animated scrollbar with yellow default state, neon purple active state, glassmorphic effects, and full light/dark mode support. COMPLETED
- ✅ **Phase 0**: Landing page styling - Dark theme unified, neobrutalist buttons with yellow/purple states, GitHub authentication UI, responsive design. COMPLETED

## System Architecture
The project is structured as a monorepo using Turborepo and pnpm workspaces, encompassing both frontend and backend applications.

### UI/UX Decisions
- **Design Strategy**: A hybrid approach combining Glassmorphism and Neobrutalism.
- **Color Schemes**: Supports dark/light mode via `next-themes`.
- **Typography**:
    - Headings: **Space Grotesk** (700 weight)
    - Body: **Manrope** (400-800 weight)
    - Code: **JetBrains Mono**
- **Iconography**: Heroicons integration.
- **Component Variants**: Includes "glass," "brutal," and "gradient" styles for UI components.
- **Branding**: Features a rotating hexagon lens logo, specified in `BRANDING.md`.
- **Custom Scrollbar (Phase 0.6)**: Neobrutalist animated scrollbar with:
  - Default state: Yellow (#FACC15) brutal design with 2px black border and hard shadows
  - Active/Drag state: Neon purple (#7C3AED light mode, #A855F7 dark mode) with Heroicons double chevron icon
  - Blurred background track with glassmorphic backdrop-filter
  - Smooth 0.3s cubic-bezier transitions
  - Both light and dark modes fully themed

### Technical Implementations
- **Monorepo Tool**: Turborepo for managing workspaces.
- **Frontend**: `apps/studio` is a Next.js 14 application running on port 5000, utilizing NextAuth for GitHub authentication.
- **Backend**: `apps/api` is a Fastify application running on port 3001, responsible for project generation and GitHub integration, leveraging LLMs for code generation.
- **State Management**: Session management handled by NextAuth.
- **Database**: PostgreSQL with Drizzle ORM for database interactions and migrations.
- **Caching**: Dragonfly (Redis-compatible) for high-performance caching, chosen for its superior throughput and lower latency.
- **Storage**: IPFS for decentralized, content-addressable storage, offering cost savings and immutability. Pinata is used as a pinning service.
- **Code Quality**: ESLint, Prettier, Vitest (70% coverage goal), Playwright for E2E testing, and Husky for pre-commit hooks.
- **Development Workflow**: Enforces conventional commit messages and a trunk-based development strategy.
- **TypeScript**: Complete end-to-end TypeScript migration with proper forwardRef typing for all 30+ UI components.

### Feature Specifications
- **Project Generation**: Core feature enabling web project creation via LLMs.
- **GitHub Integration**: Facilitates repository creation and management through GitHub API helpers and a GitHub App.
- **User Authentication**: NextAuth with GitHub OAuth for secure access.
- **LLM Integration**: Supports multiple LLM models (DeepSeek, Qwen, StarCoder) via Text Generation Inference (TGI).

### System Design Choices
- **Deployment**: Vercel for frontend and Railway for backend, configured for autoscale.
- **Microservices**: Services for TGI and a sandbox environment for code execution.
- **ADRs**: All major architectural decisions are documented in Architecture Decision Records (ADRs).

## External Dependencies
- **Authentication**: NextAuth (with GitHub OAuth provider)
- **Database**: PostgreSQL
- **LLM Service**: Text Generation Inference (TGI)
- **Cloud Deployment**: Vercel (frontend), Railway (backend)
- **Caching**: Dragonfly
- **Decentralized Storage**: IPFS (with Pinata pinning service)
- **GitHub**: GitHub API, GitHub App
- **Font Hosting**: Google Fonts
- **Icons**: Heroicons

## TypeScript Migration Status (Phase 1.4)
All 30+ UI components have been successfully migrated to TypeScript with proper typing:
- Alert, Badge, Button, Card, CodeBlock, Dialog, Dropdown, IconButton, Input, Pagination, Select, Sidebar (8 components), Tabs, Textarea, Tooltip
- ThemeProvider, all forwardRef components with correct HTML element types
- Custom prop interfaces for variant support and component-specific requirements
- Production build: ✅ 100% successful
- Dev server: ✅ Running perfectly with zero errors
