export type TemplateLanguage = 'javascript' | 'typescript' | 'python' | 'go' | 'rust';

export type TemplateFramework = 
  | 'none'
  | 'express'
  | 'nextjs'
  | 'fastify'
  | 'nestjs'
  | 'fastapi'
  | 'flask'
  | 'gin'
  | 'axum';

export interface TemplateFile {
  path: string;
  content: string;
  executable?: boolean;
}

export interface TemplateOptions {
  includeTests?: boolean;
  includeReadme?: boolean;
  includeDocker?: boolean;
  includeCi?: boolean;
  author?: string;
}

export interface TemplateVariables {
  projectName: string;
  description: string;
  author: string;
  [key: string]: string;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  language: TemplateLanguage;
  framework: TemplateFramework;
  version: string;
  tags: string[];
  files: TemplateFile[];
  optionalFiles?: {
    tests?: TemplateFile[];
    readme?: TemplateFile[];
    docker?: TemplateFile[];
    ci?: TemplateFile[];
  };
}

export interface TemplateMetadata {
  id: string;
  name: string;
  description: string;
  language: TemplateLanguage;
  framework: TemplateFramework;
  version: string;
  tags: string[];
}

export interface RenderedTemplate {
  id: string;
  name: string;
  language: TemplateLanguage;
  framework: TemplateFramework;
  files: TemplateFile[];
}

export interface ListTemplatesQuery {
  language?: TemplateLanguage;
  framework?: TemplateFramework;
  tag?: string;
}

export interface ListTemplatesResponse {
  total: number;
  templates: TemplateMetadata[];
}

export interface GetTemplateResponse {
  template: Template;
}

export interface RenderTemplateRequest {
  templateId: string;
  variables: TemplateVariables;
  options?: TemplateOptions;
}

export interface RenderTemplateResponse {
  projectName: string;
  language: TemplateLanguage;
  framework: TemplateFramework;
  files: TemplateFile[];
  totalFiles: number;
}
