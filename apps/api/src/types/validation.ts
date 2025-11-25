import { z } from 'zod';

export const CreateProjectSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  language: z.string().min(1).max(50),
  template: z.string().max(100).optional(),
  isPublic: z.boolean().default(false),
});

export const UpdateProjectSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional(),
  isPublic: z.boolean().optional(),
});

export const GenerateSchema = z.object({
  prompt: z.string().min(5).max(2000),
  language: z.string().min(1).max(50),
  template: z.string().max(100).optional(),
  model: z.enum(['auto', 'deepseek-33b', 'qwen-32b', 'starcoder-7b']).default('auto'),
  advanced: z.object({
    maxTokens: z.number().min(100).max(8192).optional(),
    temperature: z.number().min(0).max(2).optional(),
    includeTests: z.boolean().default(true),
    includeREADME: z.boolean().default(true),
  }).optional(),
});

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;
export type UpdateProjectInput = z.infer<typeof UpdateProjectSchema>;
export type GenerateInput = z.infer<typeof GenerateSchema>;
