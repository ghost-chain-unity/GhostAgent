import type {
  ContextItem,
  ContextWindowConfig,
  ContextWindowResult,
  ContentPriority,
  TokenBudget,
} from './types.js';

const DEFAULT_CONTEXT_CONFIG: ContextWindowConfig = {
  maxTokens: 32768,
  reserveForResponse: 8192,
  reserveForSystemPrompt: 2048,
  truncationStrategy: 'priority',
};

const PRIORITY_ORDER: ContentPriority[] = ['critical', 'high', 'medium', 'low'];

const CHARS_PER_TOKEN = 4;

export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

export function estimateTokensForItems(items: ContextItem[]): number {
  return items.reduce((total, item) => {
    return total + (item.tokenCount ?? estimateTokens(item.content));
  }, 0);
}

export function calculateTokenBudget(
  config: Partial<ContextWindowConfig> = {}
): TokenBudget {
  const fullConfig = { ...DEFAULT_CONTEXT_CONFIG, ...config };
  const { maxTokens, reserveForResponse, reserveForSystemPrompt } = fullConfig;

  const system = reserveForSystemPrompt;
  const response = reserveForResponse;
  const user = maxTokens - system - response;

  return {
    total: maxTokens,
    system,
    user: Math.max(0, user),
    response,
    remaining: Math.max(0, user),
  };
}

export function createContextItem(
  content: string,
  priority: ContentPriority,
  type: ContextItem['type'],
  label?: string
): ContextItem {
  return {
    content,
    priority,
    type,
    label,
    tokenCount: estimateTokens(content),
  };
}

export function sortByPriority(items: ContextItem[]): ContextItem[] {
  return [...items].sort((a, b) => {
    const priorityA = PRIORITY_ORDER.indexOf(a.priority);
    const priorityB = PRIORITY_ORDER.indexOf(b.priority);
    return priorityA - priorityB;
  });
}

export function truncateText(
  text: string,
  maxTokens: number,
  strategy: 'head' | 'tail' | 'middle' = 'tail'
): string {
  const currentTokens = estimateTokens(text);
  if (currentTokens <= maxTokens) return text;

  const maxChars = maxTokens * CHARS_PER_TOKEN;

  switch (strategy) {
    case 'head':
      return text.slice(0, maxChars) + '\n... [truncated]';
    case 'tail':
      return '... [truncated]\n' + text.slice(-maxChars);
    case 'middle': {
      const halfChars = Math.floor(maxChars / 2);
      return (
        text.slice(0, halfChars) +
        '\n... [truncated] ...\n' +
        text.slice(-halfChars)
      );
    }
    default:
      return text.slice(0, maxChars) + '\n... [truncated]';
  }
}

export function smartSplitCode(
  code: string,
  maxTokens: number
): { content: string; truncated: boolean } {
  const currentTokens = estimateTokens(code);
  if (currentTokens <= maxTokens) {
    return { content: code, truncated: false };
  }

  const lines = code.split('\n');
  const maxChars = maxTokens * CHARS_PER_TOKEN;
  let result: string[] = [];
  let charCount = 0;

  const importLines: string[] = [];
  const functionStarts: number[] = [];
  const classStarts: number[] = [];

  lines.forEach((line, index) => {
    if (line.match(/^import\s|^from\s|^const\s.*=\s*require|^#include/)) {
      importLines.push(line);
    }
    if (line.match(/^(export\s+)?(async\s+)?function\s|^(export\s+)?const\s+\w+\s*=\s*(async\s+)?\(/)) {
      functionStarts.push(index);
    }
    if (line.match(/^(export\s+)?class\s|^(export\s+)?interface\s|^(export\s+)?type\s/)) {
      classStarts.push(index);
    }
  });

  for (const line of importLines) {
    if (charCount + line.length + 1 > maxChars * 0.3) break;
    result.push(line);
    charCount += line.length + 1;
  }

  if (result.length > 0) {
    result.push('');
    charCount += 1;
  }

  const remainingChars = maxChars - charCount - 50;
  const middleStart = Math.floor(lines.length * 0.2);
  const middleEnd = Math.min(middleStart + Math.floor(remainingChars / 50), lines.length);

  for (let i = middleStart; i < middleEnd && charCount < maxChars - 50; i++) {
    const line = lines[i];
    if (charCount + line.length + 1 > maxChars - 50) break;
    result.push(line);
    charCount += line.length + 1;
  }

  result.push('\n// ... [code truncated for context window] ...');

  return { content: result.join('\n'), truncated: true };
}

export function fitToContextWindow(
  items: ContextItem[],
  config: Partial<ContextWindowConfig> = {}
): ContextWindowResult {
  const fullConfig = { ...DEFAULT_CONTEXT_CONFIG, ...config };
  const budget = calculateTokenBudget(fullConfig);
  const availableTokens = budget.user;

  const sortedItems = sortByPriority(items);
  const includedItems: ContextItem[] = [];
  let totalTokens = 0;
  let truncatedCount = 0;

  for (const item of sortedItems) {
    const itemTokens = item.tokenCount ?? estimateTokens(item.content);

    if (totalTokens + itemTokens <= availableTokens) {
      includedItems.push({ ...item, tokenCount: itemTokens });
      totalTokens += itemTokens;
    } else if (item.priority === 'critical') {
      const remainingTokens = availableTokens - totalTokens;
      if (remainingTokens > 100) {
        const truncatedContent = truncateText(item.content, remainingTokens);
        const truncatedTokens = estimateTokens(truncatedContent);
        includedItems.push({
          ...item,
          content: truncatedContent,
          tokenCount: truncatedTokens,
        });
        totalTokens += truncatedTokens;
        truncatedCount++;
      }
    } else {
      truncatedCount++;
    }
  }

  return {
    items: includedItems,
    totalTokens,
    truncated: truncatedCount > 0,
    truncatedItems: truncatedCount,
    availableTokens,
  };
}

export function fitProportionally(
  items: ContextItem[],
  config: Partial<ContextWindowConfig> = {}
): ContextWindowResult {
  const fullConfig = { ...DEFAULT_CONTEXT_CONFIG, ...config };
  const budget = calculateTokenBudget(fullConfig);
  const availableTokens = budget.user;

  const totalRequestedTokens = estimateTokensForItems(items);

  if (totalRequestedTokens <= availableTokens) {
    return {
      items: items.map(item => ({
        ...item,
        tokenCount: item.tokenCount ?? estimateTokens(item.content),
      })),
      totalTokens: totalRequestedTokens,
      truncated: false,
      truncatedItems: 0,
      availableTokens,
    };
  }

  const ratio = availableTokens / totalRequestedTokens;
  const resultItems: ContextItem[] = [];
  let totalTokens = 0;
  let truncatedCount = 0;

  for (const item of items) {
    const itemTokens = item.tokenCount ?? estimateTokens(item.content);
    const targetTokens = Math.floor(itemTokens * ratio);

    if (targetTokens < 50) {
      truncatedCount++;
      continue;
    }

    if (targetTokens >= itemTokens) {
      resultItems.push({ ...item, tokenCount: itemTokens });
      totalTokens += itemTokens;
    } else {
      const truncatedContent = truncateText(item.content, targetTokens);
      const actualTokens = estimateTokens(truncatedContent);
      resultItems.push({
        ...item,
        content: truncatedContent,
        tokenCount: actualTokens,
      });
      totalTokens += actualTokens;
      truncatedCount++;
    }
  }

  return {
    items: resultItems,
    totalTokens,
    truncated: true,
    truncatedItems: truncatedCount,
    availableTokens,
  };
}

export class ContextWindowManager {
  private config: ContextWindowConfig;
  private items: ContextItem[] = [];

  constructor(config: Partial<ContextWindowConfig> = {}) {
    this.config = { ...DEFAULT_CONTEXT_CONFIG, ...config };
  }

  addItem(
    content: string,
    priority: ContentPriority,
    type: ContextItem['type'],
    label?: string
  ): this {
    this.items.push(createContextItem(content, priority, type, label));
    return this;
  }

  addCode(code: string, priority: ContentPriority = 'high', label?: string): this {
    return this.addItem(code, priority, 'code', label);
  }

  addError(error: string, priority: ContentPriority = 'critical', label?: string): this {
    return this.addItem(error, priority, 'error', label);
  }

  addContext(context: string, priority: ContentPriority = 'medium', label?: string): this {
    return this.addItem(context, priority, 'context', label);
  }

  addExample(example: string, priority: ContentPriority = 'low', label?: string): this {
    return this.addItem(example, priority, 'example', label);
  }

  addInstruction(instruction: string, priority: ContentPriority = 'high', label?: string): this {
    return this.addItem(instruction, priority, 'instruction', label);
  }

  clear(): this {
    this.items = [];
    return this;
  }

  getItems(): ContextItem[] {
    return [...this.items];
  }

  getTotalTokens(): number {
    return estimateTokensForItems(this.items);
  }

  getBudget(): TokenBudget {
    const budget = calculateTokenBudget(this.config);
    return {
      ...budget,
      remaining: budget.user - this.getTotalTokens(),
    };
  }

  fit(): ContextWindowResult {
    return this.config.truncationStrategy === 'proportional'
      ? fitProportionally(this.items, this.config)
      : fitToContextWindow(this.items, this.config);
  }

  buildContextString(separator: string = '\n\n'): string {
    const result = this.fit();
    return result.items
      .map(item => {
        if (item.label) {
          return `[${item.label}]\n${item.content}`;
        }
        return item.content;
      })
      .join(separator);
  }

  updateConfig(config: Partial<ContextWindowConfig>): this {
    this.config = { ...this.config, ...config };
    return this;
  }

  getConfig(): ContextWindowConfig {
    return { ...this.config };
  }
}

export function createContextManager(
  config?: Partial<ContextWindowConfig>
): ContextWindowManager {
  return new ContextWindowManager(config);
}
