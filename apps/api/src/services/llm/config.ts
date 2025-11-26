import type { ModelConfig, ModelTier, GenerationParameters, ClientConfig } from './types.js';

export const DEFAULT_GENERATION_PARAMETERS: GenerationParameters = {
  temperature: 0.2,
  topP: 0.95,
  topK: 50,
  maxTokens: 4096,
  stopSequences: ['</code>', '<|endoftext|>', '<|end|>', '```\n\n'],
  repetitionPenalty: 1.1,
  doSample: true,
};

export const DEFAULT_CLIENT_CONFIG: ClientConfig = {
  endpoint: process.env.LLM_ENDPOINT || 'http://localhost:8080',
  timeout: 60000,
  maxRetries: 3,
  retryDelay: 1000,
  defaultModel: 'starcoder2-7b',
};

export const MODEL_CONFIGS: Record<string, ModelConfig> = {
  'starcoder2-7b': {
    id: 'starcoder2-7b',
    name: 'StarCoder 2 7B',
    tier: 'fast',
    maxTokens: 8192,
    contextWindow: 16384,
    defaultParameters: {
      ...DEFAULT_GENERATION_PARAMETERS,
      temperature: 0.2,
      maxTokens: 4096,
    },
    costPerInputToken: 0.00001,
    costPerOutputToken: 0.00002,
    capabilities: ['code-generation', 'code-completion'],
    supportedLanguages: ['javascript', 'typescript', 'python', 'go', 'rust', 'java', 'cpp'],
    description: 'Fast code generation model, ideal for simple projects and quick prototypes',
  },

  'codeqwen-1.5-7b': {
    id: 'codeqwen-1.5-7b',
    name: 'CodeQwen 1.5 7B',
    tier: 'fast',
    maxTokens: 8192,
    contextWindow: 32768,
    defaultParameters: {
      ...DEFAULT_GENERATION_PARAMETERS,
      temperature: 0.2,
      maxTokens: 4096,
    },
    costPerInputToken: 0.00001,
    costPerOutputToken: 0.00002,
    capabilities: ['code-generation', 'code-completion', 'instruction-following'],
    supportedLanguages: ['javascript', 'typescript', 'python', 'go', 'rust', 'java', 'cpp'],
    description: 'Excellent code completion model with large context window',
  },

  'deepseek-coder-33b': {
    id: 'deepseek-coder-33b',
    name: 'DeepSeek Coder 33B Instruct',
    tier: 'quality',
    maxTokens: 16384,
    contextWindow: 32768,
    defaultParameters: {
      ...DEFAULT_GENERATION_PARAMETERS,
      temperature: 0.1,
      maxTokens: 8192,
    },
    costPerInputToken: 0.00005,
    costPerOutputToken: 0.0001,
    capabilities: ['code-generation', 'code-completion', 'code-fixing', 'instruction-following'],
    supportedLanguages: ['javascript', 'typescript', 'python', 'go', 'rust', 'java', 'cpp'],
    description: 'Best open-source code model, ideal for complex projects requiring high quality',
  },

  'qwen2.5-coder-32b': {
    id: 'qwen2.5-coder-32b',
    name: 'Qwen 2.5 Coder 32B Instruct',
    tier: 'quality',
    maxTokens: 16384,
    contextWindow: 131072,
    defaultParameters: {
      ...DEFAULT_GENERATION_PARAMETERS,
      temperature: 0.1,
      maxTokens: 8192,
    },
    costPerInputToken: 0.00005,
    costPerOutputToken: 0.0001,
    capabilities: ['code-generation', 'code-completion', 'code-fixing', 'code-explanation', 'instruction-following'],
    supportedLanguages: ['javascript', 'typescript', 'python', 'go', 'rust', 'java', 'cpp', 'sql'],
    description: 'State-of-the-art multilingual code model with massive context window',
  },

  'codellama-13b-instruct': {
    id: 'codellama-13b-instruct',
    name: 'CodeLlama 13B Instruct',
    tier: 'specialized',
    maxTokens: 8192,
    contextWindow: 16384,
    defaultParameters: {
      ...DEFAULT_GENERATION_PARAMETERS,
      temperature: 0.3,
      maxTokens: 4096,
    },
    costPerInputToken: 0.00002,
    costPerOutputToken: 0.00004,
    capabilities: ['code-fixing', 'code-explanation', 'instruction-following'],
    supportedLanguages: ['javascript', 'typescript', 'python', 'go', 'rust', 'java', 'cpp'],
    description: 'Specialized for code explanations and bug fixing',
  },

  'sqlcoder-7b': {
    id: 'sqlcoder-7b',
    name: 'SQLCoder 7B',
    tier: 'specialized',
    maxTokens: 4096,
    contextWindow: 8192,
    defaultParameters: {
      ...DEFAULT_GENERATION_PARAMETERS,
      temperature: 0.1,
      maxTokens: 2048,
      stopSequences: [';', '```', '<|endoftext|>'],
    },
    costPerInputToken: 0.00001,
    costPerOutputToken: 0.00002,
    capabilities: ['sql-generation'],
    supportedLanguages: ['sql'],
    description: 'Specialized SQL generation model for database schema and queries',
  },
};

export function getModelConfig(modelId: string): ModelConfig | undefined {
  return MODEL_CONFIGS[modelId];
}

export function getModelsByTier(tier: ModelTier): ModelConfig[] {
  return Object.values(MODEL_CONFIGS).filter(model => model.tier === tier);
}

export function getAllModels(): ModelConfig[] {
  return Object.values(MODEL_CONFIGS);
}

export function getDefaultModelForComplexity(
  complexity: 'simple' | 'complex' | 'fix',
  language?: string
): string {
  switch (complexity) {
    case 'simple':
      return 'starcoder2-7b';
    case 'complex':
      if (language === 'python' || language === 'javascript' || language === 'typescript') {
        return 'deepseek-coder-33b';
      }
      return 'qwen2.5-coder-32b';
    case 'fix':
      return 'codellama-13b-instruct';
    default:
      return 'starcoder2-7b';
  }
}

export function estimateTokenCount(text: string): number {
  return Math.ceil(text.length / 4);
}

export function estimateCost(
  modelId: string,
  inputTokens: number,
  outputTokens: number
): number {
  const config = getModelConfig(modelId);
  if (!config) return 0;

  return (
    inputTokens * config.costPerInputToken +
    outputTokens * config.costPerOutputToken
  );
}

export function validateModelForLanguage(modelId: string, language: string): boolean {
  const config = getModelConfig(modelId);
  if (!config) return false;

  return config.supportedLanguages.includes(language as any);
}
