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
- ✅ **Phase 1.4**: Deployment Pipeline - COMPLETE TypeScript Migration (50+ Components). All UI components converted from React.forwardRef to regular functions returning JSX.Element for React 19 strict compatibility. Components include: Alert (3), Badge, Button, Card (6), CodeBlock, Dialog (5), Dropdown (8), Footer (13), IconButton, Input, Navbar, Pagination (3), Select (5), Sidebar (8), Tabs (3), Textarea, Tooltip. All components with proper type interfaces, variant support ("glass", "brutal", "gradient", etc.), and HTML element references. Production build 100% successful. vercel.json, railway.toml configured. GitHub Actions CI/CD workflows complete. Comprehensive DEPLOYMENT.md guide. All ADR-009 requirements met. Dev server running perfectly with zero errors. COMPLETED ✅
- ✅ **Phase 2.1 & 2.2**: Backend API Enhancement + Advanced Code Generation - Rate limiting, API key authentication, 13 project templates, streaming responses, file upload/download. LLM multi-model support (DeepSeek, Qwen, StarCoder), ModelRouter with fallback/retry logic, ResponseParser, prompt templates library. COMPLETED ✅
- ✅ **Phase 0.6**: Custom Scrollbar - Neobrutalist animated scrollbar with yellow default state, neon purple active state, glassmorphic effects, and full light/dark mode support. COMPLETED
- ✅ **Phase 0**: Landing page styling - Dark theme unified, neobrutalist buttons with yellow/purple states, GitHub authentication UI, responsive design. COMPLETED
- ✅ **Frontend Enhancement (Nov 26)**: Landing page UX improvements - Updated hero badges to "Free Tier", "Usage-based", "GitHub Native". Button text upgraded to "START BUILD"/"BUILD NOW". Terminal animation component with character-by-character typing (non-looping). Post-animation CTA highlight effect (scale 1.04 + 8px glow, 180ms ease-out). Premium conversion UX pattern (Vercel/Railway style). Full GitHub OAuth integration. COMPLETED ✅
- ✅ **Phase 2.3**: GitHub Integration - GitHubAppClient wrapper, GitHubInstallationService, repository management (create, files, branches), secure token storage, GitHub App webhooks, installation flow. COMPLETED ✅
- ✅ **Phase 2.4 (Nov 27)**: Dragonfly Caching Infrastructure - Production-ready DragonflyClient wrapper with connection pooling (min/max sizing, health checks on acquire/release, automatic replacement provisioning). Cache strategies: session (sliding expiration), rate limiting (token bucket + sliding window), LLM responses (hash-based deduplication), GitHub API (token-aware TTL). Cache invalidation with TTL and manual API. Analytics with atomic HINCRBY/HINCRBYFLOAT metrics. Circuit breaker pattern. Cache middleware using onSend hook. API routes (/api/v1/cache) for invalidation and analytics. COMPLETED ✅
- ✅ **Phase 2.5 (Nov 27)**: IPFS Storage Infrastructure - Complete IPFS storage service with Pinata SDK integration. Features: PinataClient wrapper with authentication (API key/JWT), file/directory upload with chunking, CID-based content addressing, gateway URL generation, connection testing. IPFSService with database integration (ipfs_content table), content tracking by project, storage stats, expired pin detection, orphaned content cleanup. Cleanup utilities for automated maintenance. API routes (/api/v1/storage) for upload, download, content management, project content listing, and cleanup operations. Full TypeScript with error handling and type safety. COMPLETED ✅
- ✅ **Phase 2.6 (Nov 28)**: Sandbox Service - Complete code execution sandbox with multi-layer security hardening. Features: CodeExecutor with child process isolation (JavaScript via isolated-vm, Python/Go/Rust via child processes), SecurityScanner with regex-based pattern detection and code sanitization, JobQueue with priority queue and result caching, AuditLogger for security tracking. **Security measures**: Server-side MAX_RESOURCE_LIMITS enforcement (256MB max memory, 30s max timeout, 10KB max code), blocked environment variables (PATH, LD_PRELOAD, DYLD_*, secrets), absolute runtime path resolution, safe PATH constant, argument sanitization blocking dangerous flags (-c, -e, --eval), allowed local paths only within tempDir. API routes (/api/v1/sandbox) for execute, scan, job status, SSE streaming, and queue stats. Note: Full production-grade isolation requires container/namespace isolation not available in Replit environment. COMPLETED ✅
- ✅ **Phase 2.7 (Nov 28)**: Frontend Enhancement - Comprehensive UI component library. Features: ProjectWizard (4-step wizard with validation), StepIndicator (3 variants), TemplateSelector with language icons. CodePreview with syntax highlighting and line numbers, FileTree with file type icons. TemplateGallery with filtering/sorting, TemplateCard with difficulty indicators. GenerationProgress with SSE hook (useGenerationSSE), GenerationLogs terminal view. GitHub UI: RepositorySelector, BranchSelector, CommitDialog, GitHubStatus. UserDashboard with QuickActions, UsageStats, GenerationHistory. All components follow neobrutalist/glassmorphism design system. COMPLETED ✅
- ✅ **Phase 2.8 (Nov 28)**: Production Deployment & Configuration Fix - Backend package.json fixed for TypeScript compilation (tsx). Environment validation added to startup (DATABASE_URL required, warns on missing secrets). Frontend API client wrapper created for dynamic endpoint resolution. next.config.js updated with security headers (CSP, X-Frame-Options, etc) and production-ready configuration. vercel.json and .env files updated with proper environment variable documentation. Comprehensive deployment documentation created: DEPLOYMENT_COMPLETE.md (end-to-end guide), LLM_SETUP_GUIDE.md (TGI setup with Railway/Modal/Local options), SECRETS_SETUP_GUIDE.md (secret generation, rotation, security best practices). All localhost hardcoded references removed. Production-ready configuration completed. COMPLETED ✅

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
- **TypeScript**: Complete end-to-end TypeScript migration with 50+ UI components fully typed using React 19-compatible patterns.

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

## TypeScript Migration Status (Phase 1.4) - COMPLETE ✅
**50+ UI components** have been successfully migrated to TypeScript with full React 19 compatibility:

### Component Library (50+ Components):
- **Alert System**: Alert, AlertTitle, AlertDescription
- **Card System**: Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter
- **Dialog System**: Dialog, DialogOverlay, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogFooter
- **Dropdown Menu**: DropdownMenuSubTrigger, DropdownMenuSubContent, DropdownMenuContent, DropdownMenuItem, DropdownMenuCheckboxItem, DropdownMenuRadioItem, DropdownMenuLabel, DropdownMenuSeparator
- **Select System**: SelectTrigger, SelectScrollUpButton, SelectScrollDownButton, SelectContent, SelectLabel, SelectItem, SelectSeparator
- **Pagination**: Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationPrevious, PaginationNext, PaginationEllipsis
- **Tabs System**: TabsList, TabsTrigger, TabsContent
- **Sidebar**: Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarNav, SidebarNavItem, SidebarNavLink, SidebarDrawer, SidebarDrawerTrigger, SidebarDrawerContent
- **Footer**: Footer, FooterContent, FooterGrid, FooterSection, FooterBrand, FooterBrandText, FooterTitle, FooterText, FooterLink, FooterDivider, FooterBottom, FooterCopyright, FooterSocial
- **Individual Components**: Badge, Button, CodeBlock, IconButton, Input, Navbar, TextArea, Tooltip, ThemeProvider

### Implementation Details:
- ✅ All components converted from React.forwardRef to regular functions returning JSX.Element
- ✅ React 19 strict JSX type compatibility achieved
- ✅ Custom prop interfaces for variant support and component-specific requirements
- ✅ Proper HTML element type references (HTMLDivElement, HTMLButtonElement, etc.)
- ✅ All variant types properly defined ("glass", "brutal", "gradient", "neon", "outline-glow", etc.)
- ✅ @types/node installed for TypeScript configuration support
- ✅ Production build: ✅ **100% successful - Compiled successfully**
- ✅ Dev server: ✅ Running perfectly with zero errors
- ✅ Zero TypeScript errors, only minor ESLint warnings in legacy code
