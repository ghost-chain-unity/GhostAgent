import { z } from 'zod';

/**
 * UUID validation schema
 */
export const UuidSchema = z.string().uuid('Invalid UUID format');

/**
 * Pagination query parameters schema
 */
export const PaginationSchema = z.object({
  limit: z.coerce.number().min(1).max(100).default(10),
  offset: z.coerce.number().min(0).default(0),
});

export type PaginationInput = z.infer<typeof PaginationSchema>;

/**
 * Project creation schema with enhanced validation
 */
export const CreateProjectSchema = z.object({
  name: z
    .string()
    .min(1, 'Project name is required')
    .max(255, 'Project name must be less than 255 characters'),
  description: z
    .string()
    .max(1000, 'Description must be less than 1000 characters')
    .optional(),
  language: z
    .string()
    .min(1, 'Language is required')
    .max(50, 'Language name too long'),
  template: z
    .string()
    .max(100, 'Template name too long')
    .optional(),
  isPublic: z
    .boolean()
    .default(false),
});

export const UpdateProjectSchema = z.object({
  name: z
    .string()
    .min(1, 'Project name is required')
    .max(255, 'Project name must be less than 255 characters')
    .optional(),
  description: z
    .string()
    .max(1000, 'Description must be less than 1000 characters')
    .optional(),
  isPublic: z.boolean().optional(),
});

/**
 * Code generation schema with enhanced parameters
 */
export const GenerateSchema = z.object({
  prompt: z
    .string()
    .min(5, 'Prompt must be at least 5 characters')
    .max(2000, 'Prompt must be less than 2000 characters'),
  language: z
    .string()
    .min(1, 'Language is required')
    .max(50, 'Language name too long'),
  template: z
    .string()
    .max(100, 'Template name too long')
    .optional(),
  model: z
    .enum(['auto', 'deepseek-33b', 'qwen-32b', 'starcoder-7b'])
    .default('auto'),
  advanced: z.object({
    maxTokens: z
      .number()
      .min(100, 'Max tokens must be at least 100')
      .max(8192, 'Max tokens must not exceed 8192')
      .optional(),
    temperature: z
      .number()
      .min(0, 'Temperature must be between 0 and 2')
      .max(2, 'Temperature must be between 0 and 2')
      .optional(),
    topP: z
      .number()
      .min(0, 'Top P must be between 0 and 1')
      .max(1, 'Top P must be between 0 and 1')
      .default(0.95)
      .optional(),
    includeTests: z.boolean().default(true),
    includeREADME: z.boolean().default(true),
  }).optional(),
});

export const API_KEY_SCOPES = ['read:projects', 'write:projects', 'generate'] as const;

/**
 * API key creation schema
 */
export const CreateApiKeySchema = z.object({
  name: z
    .string()
    .min(1, 'API key name is required')
    .max(100, 'API key name too long'),
  scopes: z
    .array(z.enum(API_KEY_SCOPES))
    .min(1, 'At least one scope is required')
    .default(['read:projects']),
  expiresInDays: z
    .number()
    .min(1, 'Expiration must be at least 1 day')
    .max(365, 'Expiration must not exceed 365 days')
    .optional(),
});

/**
 * File upload validation constants
 */
export const FILE_UPLOAD_LIMITS = {
  MAX_FILE_SIZE: 10 * 1024 * 1024,
  MAX_PROJECT_SIZE: 50 * 1024 * 1024,
  MAX_FILES_PER_UPLOAD: 50,
} as const;

/**
 * Blocked file extensions (executables, binaries)
 */
export const BLOCKED_FILE_EXTENSIONS = [
  '.exe', '.dll', '.so', '.dylib',
  '.bat', '.cmd', '.sh', '.bash',
  '.msi', '.deb', '.rpm',
  '.bin', '.com', '.scr',
  '.ps1', '.vbs', '.wsf',
] as const;

/**
 * File path schema
 */
export const FilePathSchema = z
  .string()
  .min(1, 'File path is required')
  .max(500, 'File path must be less than 500 characters')
  .refine(
    (path) => !path.includes('..'),
    'File path cannot contain parent directory references'
  )
  .refine(
    (path) => !/[<>:"|?*\x00-\x1f]/.test(path),
    'File path contains invalid characters'
  );

/**
 * File upload metadata schema
 */
export const FileUploadMetadataSchema = z.object({
  path: FilePathSchema,
  overwrite: z.boolean().default(false),
});

/**
 * Create file schema (for non-multipart uploads)
 */
export const CreateFileSchema = z.object({
  path: FilePathSchema,
  content: z
    .string()
    .max(10 * 1024 * 1024, 'File content must be less than 10MB'),
  language: z
    .string()
    .max(50, 'Language name too long')
    .optional(),
});

/**
 * Update file schema
 */
export const UpdateFileSchema = z.object({
  content: z
    .string()
    .max(10 * 1024 * 1024, 'File content must be less than 10MB')
    .optional(),
  path: FilePathSchema.optional(),
});

/**
 * File list query parameters
 */
export const FileListQuerySchema = z.object({
  limit: z.coerce.number().min(1).max(500).default(100),
  offset: z.coerce.number().min(0).default(0),
  path: z.string().optional(),
  language: z.string().optional(),
});

/**
 * Type exports for use in route handlers
 */
export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;
export type UpdateProjectInput = z.infer<typeof UpdateProjectSchema>;
export type GenerateInput = z.infer<typeof GenerateSchema>;
export type CreateApiKeyInput = z.infer<typeof CreateApiKeySchema>;
export type FileUploadMetadata = z.infer<typeof FileUploadMetadataSchema>;
export type CreateFileInput = z.infer<typeof CreateFileSchema>;
export type UpdateFileInput = z.infer<typeof UpdateFileSchema>;
export type FileListQuery = z.infer<typeof FileListQuerySchema>;
