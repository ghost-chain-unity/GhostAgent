import type {
  PromptTemplate,
  PromptVariables,
  BuiltPrompt,
  ProjectPromptOptions,
  FixPromptOptions,
  ExplainPromptOptions,
  TestPromptOptions,
  DocumentationPromptOptions,
  RefactorPromptOptions,
} from './types.js';
import {
  getTemplate,
  PROJECT_GENERATION_TEMPLATE,
  CODE_FIXING_TEMPLATE,
  CODE_EXPLANATION_TEMPLATE,
  TEST_GENERATION_TEMPLATE,
  DOCUMENTATION_TEMPLATE,
  REFACTORING_TEMPLATE,
} from './templates.js';
import {
  estimateTokens,
  smartSplitCode,
  ContextWindowManager,
  createContextManager,
} from './context.js';

function substituteVariables(template: string, variables: PromptVariables): string {
  let result = template;

  for (const [key, value] of Object.entries(variables)) {
    const placeholder = `{${key}}`;
    const replacement = value ?? '';
    result = result.split(placeholder).join(replacement);
  }

  result = result.replace(/\{[a-zA-Z_][a-zA-Z0-9_]*\}/g, '');

  result = result.replace(/\n{3,}/g, '\n\n').trim();

  return result;
}

function buildFewShotSection(template: PromptTemplate): string {
  if (!template.fewShotExamples || template.fewShotExamples.length === 0) {
    return '';
  }

  const examples = template.fewShotExamples
    .map((example, index) => {
      return `**Example ${index + 1}**${example.description ? ` (${example.description})` : ''}:
Input: ${example.input}
Output: ${example.output}`;
    })
    .join('\n\n');

  return `\n\n---\nExamples:\n${examples}\n---\n`;
}

function buildPromptFromTemplate(
  template: PromptTemplate,
  variables: PromptVariables,
  options: {
    includeFewShot?: boolean;
    maxContextTokens?: number;
  } = {}
): BuiltPrompt {
  const { includeFewShot = false, maxContextTokens } = options;

  let systemPrompt = template.systemPrompt;
  if (includeFewShot) {
    systemPrompt += buildFewShotSection(template);
  }

  const userPrompt = substituteVariables(template.userPromptTemplate, variables);

  const fullPrompt = `${systemPrompt}\n\n${userPrompt}`;

  let finalPrompt = fullPrompt;
  if (maxContextTokens) {
    const currentTokens = estimateTokens(fullPrompt);
    if (currentTokens > maxContextTokens) {
      const codeMatch = fullPrompt.match(/```[\s\S]*?```/g);
      if (codeMatch && codeMatch.length > 0) {
        const largestCodeBlock = codeMatch.reduce((a, b) =>
          a.length > b.length ? a : b
        );
        const codeContent = largestCodeBlock.slice(
          largestCodeBlock.indexOf('\n') + 1,
          largestCodeBlock.lastIndexOf('```')
        );
        const availableForCode = maxContextTokens - estimateTokens(fullPrompt) + estimateTokens(codeContent);
        const { content: truncatedCode } = smartSplitCode(codeContent, availableForCode);

        const langMatch = largestCodeBlock.match(/```(\w+)/);
        const lang = langMatch ? langMatch[1] : '';
        finalPrompt = fullPrompt.replace(
          largestCodeBlock,
          '```' + lang + '\n' + truncatedCode + '\n```'
        );
      }
    }
  }

  return {
    systemPrompt,
    userPrompt,
    fullPrompt: finalPrompt,
    estimatedTokens: estimateTokens(finalPrompt),
    variables,
    templateId: template.id,
  };
}

export function buildProjectPrompt(
  options: ProjectPromptOptions,
  buildOptions: { includeFewShot?: boolean; maxContextTokens?: number } = {}
): BuiltPrompt {
  const variables: PromptVariables = {
    description: options.description,
    language: options.language,
    framework: options.framework ?? 'none',
    additionalContext: '',
  };

  const contextParts: string[] = [];
  if (options.includeTests) {
    contextParts.push('- Include comprehensive unit tests');
  }
  if (options.includeReadme !== false) {
    contextParts.push('- Include a detailed README.md');
  }
  if (options.additionalContext) {
    contextParts.push(options.additionalContext);
  }

  if (contextParts.length > 0) {
    variables.additionalContext = 'Additional requirements:\n' + contextParts.join('\n');
  }

  return buildPromptFromTemplate(PROJECT_GENERATION_TEMPLATE, variables, buildOptions);
}

export function buildFixPrompt(
  options: FixPromptOptions,
  buildOptions: { includeFewShot?: boolean; maxContextTokens?: number } = {}
): BuiltPrompt {
  const contextManager = createContextManager({
    maxTokens: buildOptions.maxContextTokens ?? 16384,
    reserveForResponse: 4096,
  });

  contextManager.addError(options.error, 'critical', 'Error Message');
  contextManager.addCode(options.code, 'critical', 'Source Code');
  if (options.context) {
    contextManager.addContext(options.context, 'high', 'Additional Context');
  }

  const result = contextManager.fit();
  const codeItem = result.items.find(i => i.label === 'Source Code');
  const errorItem = result.items.find(i => i.label === 'Error Message');
  const contextItem = result.items.find(i => i.label === 'Additional Context');

  const variables: PromptVariables = {
    code: codeItem?.content ?? options.code,
    error: errorItem?.content ?? options.error,
    language: options.language ?? 'auto-detect',
    fileName: options.fileName ?? 'unknown',
    context: contextItem ? `\n**Additional Context**:\n${contextItem.content}` : '',
  };

  return buildPromptFromTemplate(CODE_FIXING_TEMPLATE, variables, buildOptions);
}

export function buildExplainPrompt(
  options: ExplainPromptOptions,
  buildOptions: { includeFewShot?: boolean; maxContextTokens?: number } = {}
): BuiltPrompt {
  const detailLevelMap = {
    brief: 'brief',
    detailed: 'detailed',
    comprehensive: 'comprehensive',
  };

  const focusAreasText = options.focusAreas?.length
    ? `\n**Focus Areas**: ${options.focusAreas.join(', ')}`
    : '';

  const variables: PromptVariables = {
    code: options.code,
    language: options.language ?? 'auto-detect',
    detailLevel: detailLevelMap[options.detailLevel ?? 'detailed'],
    focusAreas: focusAreasText,
  };

  return buildPromptFromTemplate(CODE_EXPLANATION_TEMPLATE, variables, buildOptions);
}

export function buildTestPrompt(
  options: TestPromptOptions,
  buildOptions: { includeFewShot?: boolean; maxContextTokens?: number } = {}
): BuiltPrompt {
  const testFrameworkDefaults: Record<string, string> = {
    javascript: 'Jest',
    typescript: 'Vitest',
    python: 'pytest',
    go: 'testing',
    rust: 'cargo test',
    java: 'JUnit',
  };

  const coverageMap = {
    minimal: 'minimal (main happy paths only)',
    standard: 'standard (happy paths and common edge cases)',
    comprehensive: 'comprehensive (all paths including edge cases and error handling)',
  };

  const language = options.language ?? 'auto-detect';
  const testFramework =
    options.testFramework ?? testFrameworkDefaults[language] ?? 'appropriate testing framework';

  const variables: PromptVariables = {
    code: options.code,
    language,
    testFramework,
    coverage: coverageMap[options.coverage ?? 'standard'],
    context: '',
  };

  return buildPromptFromTemplate(TEST_GENERATION_TEMPLATE, variables, buildOptions);
}

export function buildDocumentationPrompt(
  options: DocumentationPromptOptions,
  buildOptions: { includeFewShot?: boolean; maxContextTokens?: number } = {}
): BuiltPrompt {
  const docStyleDefaults: Record<string, string> = {
    javascript: 'JSDoc',
    typescript: 'TSDoc',
    python: 'docstring (Google style)',
    go: 'godoc',
    rust: 'rustdoc',
  };

  const language = options.language ?? 'auto-detect';
  const docStyle = options.docStyle ?? docStyleDefaults[language] ?? 'appropriate documentation format';

  const contextParts: string[] = [];
  if (options.includeExamples !== false) {
    contextParts.push('Include usage examples in the documentation');
  }

  const variables: PromptVariables = {
    code: options.code,
    language,
    docStyle,
    context: contextParts.length > 0 ? '\n' + contextParts.join('\n') : '',
  };

  return buildPromptFromTemplate(DOCUMENTATION_TEMPLATE, variables, buildOptions);
}

export function buildRefactorPrompt(
  options: RefactorPromptOptions,
  buildOptions: { includeFewShot?: boolean; maxContextTokens?: number } = {}
): BuiltPrompt {
  const defaultGoals = [
    'Improve code readability',
    'Reduce complexity',
    'Apply SOLID principles where applicable',
    'Remove code duplication',
  ];

  const defaultConstraints = [
    'Maintain existing functionality',
    'Keep backward compatibility for public APIs',
  ];

  const goals = options.goals?.length ? options.goals : defaultGoals;
  const constraints = options.constraints?.length ? options.constraints : defaultConstraints;

  const variables: PromptVariables = {
    code: options.code,
    language: options.language ?? 'auto-detect',
    goals: goals.map(g => `- ${g}`).join('\n'),
    constraints: constraints.map(c => `- ${c}`).join('\n'),
  };

  return buildPromptFromTemplate(REFACTORING_TEMPLATE, variables, buildOptions);
}

export function buildCustomPrompt(
  templateId: string,
  variables: PromptVariables,
  buildOptions: { includeFewShot?: boolean; maxContextTokens?: number } = {}
): BuiltPrompt {
  const template = getTemplate(templateId);
  if (!template) {
    throw new Error(`Template not found: ${templateId}`);
  }

  return buildPromptFromTemplate(template, variables, buildOptions);
}

export class PromptBuilder {
  private template: PromptTemplate;
  private variables: PromptVariables = {};
  private contextManager: ContextWindowManager;
  private includeFewShot: boolean = false;
  private maxContextTokens?: number;

  constructor(template: PromptTemplate | string) {
    if (typeof template === 'string') {
      const found = getTemplate(template);
      if (!found) {
        throw new Error(`Template not found: ${template}`);
      }
      this.template = found;
    } else {
      this.template = template;
    }

    this.contextManager = createContextManager();
  }

  setVariable(key: string, value: string): this {
    this.variables[key] = value;
    return this;
  }

  setVariables(variables: PromptVariables): this {
    this.variables = { ...this.variables, ...variables };
    return this;
  }

  withFewShot(include: boolean = true): this {
    this.includeFewShot = include;
    return this;
  }

  withMaxTokens(tokens: number): this {
    this.maxContextTokens = tokens;
    return this;
  }

  addContext(content: string, priority: 'critical' | 'high' | 'medium' | 'low' = 'medium'): this {
    this.contextManager.addContext(content, priority);
    return this;
  }

  addCode(code: string, label?: string): this {
    this.contextManager.addCode(code, 'high', label);
    return this;
  }

  build(): BuiltPrompt {
    const contextString = this.contextManager.buildContextString();
    if (contextString) {
      this.variables.context = (this.variables.context ?? '') + '\n' + contextString;
    }

    return buildPromptFromTemplate(this.template, this.variables, {
      includeFewShot: this.includeFewShot,
      maxContextTokens: this.maxContextTokens,
    });
  }

  getTemplate(): PromptTemplate {
    return this.template;
  }

  getVariables(): PromptVariables {
    return { ...this.variables };
  }

  getContextManager(): ContextWindowManager {
    return this.contextManager;
  }
}

export function createPromptBuilder(template: PromptTemplate | string): PromptBuilder {
  return new PromptBuilder(template);
}
