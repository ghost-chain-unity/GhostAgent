import type { SupportedLanguage } from '../llm/types.js';

export type PromptType =
  | 'project-generation'
  | 'code-fixing'
  | 'code-explanation'
  | 'test-generation'
  | 'documentation'
  | 'refactoring';

export type ContentPriority = 'critical' | 'high' | 'medium' | 'low';

export interface PromptTemplate {
  id: string;
  name: string;
  type: PromptType;
  systemPrompt: string;
  userPromptTemplate: string;
  variables: string[];
  fewShotExamples?: FewShotExample[];
  defaultParameters?: PromptParameters;
}

export interface FewShotExample {
  input: string;
  output: string;
  description?: string;
}

export interface PromptParameters {
  temperature?: number;
  maxTokens?: number;
  stopSequences?: string[];
}

export interface PromptVariables {
  description?: string;
  language?: string;
  framework?: string;
  code?: string;
  error?: string;
  files?: string;
  context?: string;
  testFramework?: string;
  docStyle?: string;
  [key: string]: string | undefined;
}

export interface BuiltPrompt {
  systemPrompt: string;
  userPrompt: string;
  fullPrompt: string;
  estimatedTokens: number;
  variables: PromptVariables;
  templateId: string;
}

export interface ProjectPromptOptions {
  description: string;
  language: SupportedLanguage | string;
  framework?: string;
  includeTests?: boolean;
  includeReadme?: boolean;
  additionalContext?: string;
}

export interface FixPromptOptions {
  code: string;
  error: string;
  language?: string;
  context?: string;
  fileName?: string;
}

export interface ExplainPromptOptions {
  code: string;
  language?: string;
  detailLevel?: 'brief' | 'detailed' | 'comprehensive';
  focusAreas?: string[];
}

export interface TestPromptOptions {
  code: string;
  language?: string;
  framework?: string;
  testFramework?: string;
  coverage?: 'minimal' | 'standard' | 'comprehensive';
}

export interface DocumentationPromptOptions {
  code: string;
  language?: string;
  docStyle?: 'jsdoc' | 'tsdoc' | 'docstring' | 'rustdoc' | 'godoc';
  includeExamples?: boolean;
}

export interface RefactorPromptOptions {
  code: string;
  language?: string;
  goals?: string[];
  constraints?: string[];
}

export interface ContextItem {
  content: string;
  priority: ContentPriority;
  type: 'code' | 'error' | 'context' | 'example' | 'instruction';
  label?: string;
  tokenCount?: number;
}

export interface ContextWindowConfig {
  maxTokens: number;
  reserveForResponse: number;
  reserveForSystemPrompt: number;
  truncationStrategy: 'priority' | 'proportional' | 'tail';
}

export interface ContextWindowResult {
  items: ContextItem[];
  totalTokens: number;
  truncated: boolean;
  truncatedItems: number;
  availableTokens: number;
}

export interface TokenBudget {
  total: number;
  system: number;
  user: number;
  response: number;
  remaining: number;
}
