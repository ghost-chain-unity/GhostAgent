# Code Documentation Standards

This document outlines the documentation standards for Ghost Agent codebase.

## JSDoc Standards

### Function Documentation

All functions must include JSDoc comments with proper typing:

```typescript
/**
 * Brief description of what the function does
 * 
 * Longer explanation if needed, including any important details
 * about implementation, side effects, or performance considerations.
 *
 * @param {Type} paramName - Description of parameter
 * @param {Type} [optionalParam] - Description of optional parameter
 * @returns {ReturnType} Description of return value
 * @throws {ErrorType} When this error occurs
 * @example
 * const result = myFunction(param1, param2);
 */
export function myFunction(paramName: Type, optionalParam?: Type): ReturnType {
  // implementation
}
```

### React Component Documentation

All React components must include JSDoc documentation:

```typescript
/**
 * Component brief description
 * 
 * Detailed explanation of component purpose, behavior, and any
 * important props that affect rendering.
 *
 * @component
 * @example
 * const Example = () => (
 *   <MyComponent prop1="value" prop2={true} />
 * )
 *
 * @param {Object} props - Component props
 * @param {string} props.title - Component title
 * @param {boolean} [props.disabled=false] - Disable the component
 * @param {React.ReactNode} props.children - Component children
 * @returns {React.ReactElement} Rendered component
 */
export function MyComponent({ title, disabled = false, children }: MyComponentProps): React.ReactElement {
  // implementation
}
```

### Type/Interface Documentation

```typescript
/**
 * User profile data returned from API
 * @typedef {Object} UserProfile
 * @property {string} id - Unique user identifier
 * @property {string} email - User email address
 * @property {string} name - User full name
 * @property {Date} createdAt - Account creation timestamp
 */
export interface UserProfile {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}
```

## Module-Level Documentation

Every file should start with a module description:

```typescript
/**
 * Project management utilities and helpers
 * Handles project creation, validation, and database operations
 * @module utils/project
 */
```

## API Route Documentation

API routes should document request/response contracts:

```typescript
/**
 * POST /api/v1/projects
 * Create a new project
 *
 * @param {ProjectCreateRequest} req.body - Project creation request
 * @returns {ProjectResponse} Created project with ID and metadata
 * @throws {ValidationError} 400 - Invalid request body
 * @throws {AuthenticationError} 401 - Not authenticated
 * @throws {ConflictError} 409 - Project name already exists
 *
 * @example
 * const response = await fetch('/api/v1/projects', {
 *   method: 'POST',
 *   body: JSON.stringify({ name: 'my-project', description: '...' })
 * });
 */
export async function POST(req: Request): Promise<Response> {
  // implementation
}
```

## Comment Guidelines

### Inline Comments
Use inline comments sparingly and only for complex logic:

```typescript
// Calculate exponential backoff with jitter
const backoff = Math.min(maxBackoff, initialBackoff * Math.pow(2, attempts));
const delay = backoff * (0.5 + Math.random() * 0.5);
```

### TODO Comments
Document future work with context:

```typescript
// TODO: Implement caching strategy (Phase 2) - see ADR-005
// Current performance: 500ms, target: <100ms with Dragonfly
```

## Documentation Goals

- **Clarity**: Documentation should be immediately understandable to new developers
- **Accuracy**: Keep documentation in sync with code changes
- **Completeness**: Every public API should be documented
- **Examples**: Include usage examples for complex functions/components
- **Links**: Reference related ADRs, docs, or issues

## Coverage Requirements

- **Phase 1.2**: 80% of public APIs documented
- **Phase 2**: 100% of public APIs documented
- **Maintenance**: Update documentation with code changes in same PR

## Tools

- **JSDoc**: Used for inline documentation
- **Swagger/OpenAPI**: Used for REST API documentation (see API_DOCUMENTATION.md)
- **Storybook**: Used for component documentation (future phase)

## References

- [JSDoc Documentation](https://jsdoc.app/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [React Documentation](https://react.dev/learn/conditional-rendering)
