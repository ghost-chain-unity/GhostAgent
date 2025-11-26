import { createLogger } from '../middleware/logger.js';

const logger = createLogger();

export type ComplexityLevel = 'simple' | 'medium' | 'complex';
export type ModelName = 'starcoder-7b' | 'deepseek-33b' | 'qwen-32b';

export interface ModelConfig {
  name: ModelName;
  huggingfaceId: string;
  maxTokens: number;
  contextWindow: number;
  temperature: number;
  complexity: ComplexityLevel[];
  languages: string[];
  bestFor: string[];
}

/**
 * Model configurations for different use cases
 */
export const MODELS: Record<ModelName, ModelConfig> = {
  'starcoder-7b': {
    name: 'starcoder-7b',
    huggingfaceId: 'bigcode/starcoder2-7b',
    maxTokens: 4096,
    contextWindow: 8192,
    temperature: 0.2,
    complexity: ['simple'],
    languages: ['javascript', 'typescript', 'python', 'go', 'rust'],
    bestFor: ['quick prototypes', 'templates', 'simple apps'],
  },
  'deepseek-33b': {
    name: 'deepseek-33b',
    huggingfaceId: 'deepseek-ai/deepseek-coder-33b-instruct',
    maxTokens: 8192,
    contextWindow: 32768,
    temperature: 0.1,
    complexity: ['medium', 'complex'],
    languages: ['javascript', 'typescript', 'python', 'go', 'rust', 'java', 'cpp'],
    bestFor: ['production-quality code', 'complex projects', 'code fixing'],
  },
  'qwen-32b': {
    name: 'qwen-32b',
    huggingfaceId: 'Qwen/Qwen2.5-Coder-32B-Instruct',
    maxTokens: 8192,
    contextWindow: 131072,
    temperature: 0.1,
    complexity: ['medium', 'complex'],
    languages: ['javascript', 'typescript', 'python', 'go', 'rust', 'java', 'cpp', 'csharp', 'kotlin'],
    bestFor: ['multilingual projects', 'state-of-the-art code', 'enterprise apps'],
  },
};

/**
 * Analyze prompt to estimate complexity
 */
export function analyzeComplexity(prompt: string): ComplexityLevel {
  const lowerPrompt = prompt.toLowerCase();
  
  // Keywords indicating complex projects
  const complexKeywords = ['microservice', 'distributed', 'scalable', 'production', 'enterprise', 'architecture', 'api', 'database', 'authentication', 'deployment'];
  const mediumKeywords = ['framework', 'library', 'component', 'feature', 'integration'];
  
  const complexCount = complexKeywords.filter(kw => lowerPrompt.includes(kw)).length;
  const mediumCount = mediumKeywords.filter(kw => lowerPrompt.includes(kw)).length;
  
  if (complexCount >= 3) return 'complex';
  if (mediumCount >= 2 || complexCount >= 1) return 'medium';
  return 'simple';
}

/**
 * Select best model based on complexity, language, and context
 */
export function selectModel(
  complexity: ComplexityLevel,
  language: string,
  preferredModel?: string
): ModelName {
  // Use preferred model if specified and available
  if (preferredModel && preferredModel !== 'auto') {
    const model = preferredModel.replace('auto-', '') as ModelName;
    if (model in MODELS) {
      return model;
    }
  }

  // Route based on complexity
  switch (complexity) {
    case 'simple':
      return 'starcoder-7b';

    case 'medium':
      // For medium complexity, prefer DeepSeek for most languages
      if (language === 'python') return 'deepseek-33b';
      if (language === 'javascript' || language === 'typescript') return 'deepseek-33b';
      // For less common languages, use Qwen
      return 'qwen-32b';

    case 'complex':
      // For complex projects, use larger models
      if (language === 'python' || language === 'javascript') return 'deepseek-33b';
      return 'qwen-32b';
  }
}

/**
 * Get model with fallback chain
 * If selected model is unavailable, provide alternatives
 */
export function getModelChain(
  complexity: ComplexityLevel,
  language: string
): ModelName[] {
  const primary = selectModel(complexity, language);
  
  // Create fallback chain
  const chain: ModelName[] = [primary];
  
  // Add secondary models
  if (primary === 'starcoder-7b') {
    chain.push('deepseek-33b', 'qwen-32b');
  } else if (primary === 'deepseek-33b') {
    chain.push('qwen-32b', 'starcoder-7b');
  } else {
    chain.push('deepseek-33b', 'starcoder-7b');
  }
  
  return chain;
}

/**
 * Get model configuration
 */
export function getModelConfig(modelName: ModelName): ModelConfig {
  const config = MODELS[modelName];
  if (!config) {
    logger.warn({ modelName }, 'Model not found, using default');
    return MODELS['deepseek-33b'];
  }
  return config;
}

/**
 * Validate if model supports language
 */
export function modelSupportsLanguage(modelName: ModelName, language: string): boolean {
  const config = getModelConfig(modelName);
  return config.languages.includes(language.toLowerCase());
}

/**
 * Log model selection decision
 */
export function logModelSelection(
  complexity: ComplexityLevel,
  language: string,
  selectedModel: ModelName,
  reason?: string
): void {
  logger.info(
    { complexity, language, model: selectedModel, reason },
    'Model selected'
  );
}
