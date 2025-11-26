export {
  PROJECT_GENERATION_TEMPLATE,
  CODE_FIXING_TEMPLATE,
  CODE_EXPLANATION_TEMPLATE,
  TEST_GENERATION_TEMPLATE,
  DOCUMENTATION_TEMPLATE,
  REFACTORING_TEMPLATE,
  TEMPLATES,
  getTemplate,
  getAllTemplates,
  getTemplatesByType,
} from './templates.js';

export {
  estimateTokens,
  estimateTokensForItems,
  calculateTokenBudget,
  createContextItem,
  sortByPriority,
  truncateText,
  smartSplitCode,
  fitToContextWindow,
  fitProportionally,
  ContextWindowManager,
  createContextManager,
} from './context.js';

export {
  buildProjectPrompt,
  buildFixPrompt,
  buildExplainPrompt,
  buildTestPrompt,
  buildDocumentationPrompt,
  buildRefactorPrompt,
  buildCustomPrompt,
  PromptBuilder,
  createPromptBuilder,
} from './builder.js';

export type {
  PromptType,
  ContentPriority,
  PromptTemplate,
  FewShotExample,
  PromptParameters,
  PromptVariables,
  BuiltPrompt,
  ProjectPromptOptions,
  FixPromptOptions,
  ExplainPromptOptions,
  TestPromptOptions,
  DocumentationPromptOptions,
  RefactorPromptOptions,
  ContextItem,
  ContextWindowConfig,
  ContextWindowResult,
  TokenBudget,
} from './types.js';
