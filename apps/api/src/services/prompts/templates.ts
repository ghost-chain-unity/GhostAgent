import type { PromptTemplate, FewShotExample } from './types.js';

const PROJECT_GENERATION_FEW_SHOT: FewShotExample[] = [
  {
    input: 'A simple REST API for managing todos with CRUD operations',
    output: `{
  "files": [
    {"path": "src/index.ts", "content": "import express from 'express';\\nimport { todoRouter } from './routes/todos';\\n\\nconst app = express();\\napp.use(express.json());\\napp.use('/api/todos', todoRouter);\\napp.listen(3000);"},
    {"path": "src/routes/todos.ts", "content": "import { Router } from 'express';\\nexport const todoRouter = Router();\\ntodoRouter.get('/', (req, res) => res.json(todos));"}
  ]
}`,
    description: 'Simple Express.js REST API example',
  },
];

const CODE_FIXING_FEW_SHOT: FewShotExample[] = [
  {
    input: `Code:
function add(a, b) {
  return a + c;
}

Error: ReferenceError: c is not defined`,
    output: `\`\`\`javascript
function add(a, b) {
  return a + b;
}
\`\`\`

**Explanation**: The variable \`c\` was used but never defined. Changed to \`b\` to match the function parameter.`,
    description: 'Simple variable reference fix',
  },
];

export const PROJECT_GENERATION_TEMPLATE: PromptTemplate = {
  id: 'project-generation',
  name: 'Project Generation',
  type: 'project-generation',
  systemPrompt: `You are an expert software engineer specializing in full-stack development. You write clean, production-ready code following best practices and modern conventions.

Your task is to generate complete, runnable projects based on user descriptions. Always include:
- All necessary source files with proper structure
- Configuration files (package.json, tsconfig.json, etc.)
- Environment setup files when needed
- Helpful inline comments

Output the project as a valid JSON object with a "files" array containing objects with "path" and "content" properties.`,
  userPromptTemplate: `Generate a complete, production-ready project based on this description:

{description}

Requirements:
- Language: {language}
- Framework: {framework}
- Include all necessary files (code, config, README)
- Follow best practices and modern conventions
- Add helpful comments explaining key functionality
- Ensure code is runnable without modifications

{additionalContext}

Output the project structure as JSON:
{
  "files": [
    {"path": "path/to/file", "content": "file content"},
    ...
  ]
}`,
  variables: ['description', 'language', 'framework', 'additionalContext'],
  fewShotExamples: PROJECT_GENERATION_FEW_SHOT,
  defaultParameters: {
    temperature: 0.2,
    maxTokens: 8192,
    stopSequences: ['```\n\n', '<|endoftext|>'],
  },
};

export const CODE_FIXING_TEMPLATE: PromptTemplate = {
  id: 'code-fixing',
  name: 'Code Fixing',
  type: 'code-fixing',
  systemPrompt: `You are an expert debugging assistant. You analyze code and error messages to identify and fix bugs with surgical precision.

Your responses should:
- Provide the corrected code in a code block
- Explain what was wrong and why the fix works
- Suggest preventive measures when applicable
- Be concise but thorough`,
  userPromptTemplate: `Fix the following code that is producing an error:

**File**: {fileName}
**Language**: {language}

**Code**:
\`\`\`{language}
{code}
\`\`\`

**Error**:
\`\`\`
{error}
\`\`\`

{context}

Please provide:
1. The corrected code in a code block
2. A brief explanation of what was wrong
3. Any suggestions to prevent similar issues`,
  variables: ['code', 'error', 'language', 'fileName', 'context'],
  fewShotExamples: CODE_FIXING_FEW_SHOT,
  defaultParameters: {
    temperature: 0.1,
    maxTokens: 4096,
    stopSequences: ['---', '<|endoftext|>'],
  },
};

export const CODE_EXPLANATION_TEMPLATE: PromptTemplate = {
  id: 'code-explanation',
  name: 'Code Explanation',
  type: 'code-explanation',
  systemPrompt: `You are an expert code educator. You explain code clearly and comprehensively, making complex concepts accessible to developers of all skill levels.

Your explanations should:
- Break down the code into logical sections
- Explain the purpose and functionality of each part
- Highlight important patterns and techniques
- Note any potential issues or improvements
- Use clear, concise language`,
  userPromptTemplate: `Explain the following code:

**Language**: {language}

\`\`\`{language}
{code}
\`\`\`

{focusAreas}

Please provide a {detailLevel} explanation covering:
1. Overall purpose and functionality
2. Key components and their roles
3. Important patterns or techniques used
4. Any notable considerations or edge cases`,
  variables: ['code', 'language', 'detailLevel', 'focusAreas'],
  defaultParameters: {
    temperature: 0.3,
    maxTokens: 4096,
    stopSequences: ['---', '<|endoftext|>'],
  },
};

export const TEST_GENERATION_TEMPLATE: PromptTemplate = {
  id: 'test-generation',
  name: 'Test Generation',
  type: 'test-generation',
  systemPrompt: `You are an expert test engineer. You write comprehensive, maintainable tests that catch bugs and document behavior.

Your tests should:
- Cover happy paths and edge cases
- Use descriptive test names that explain what is being tested
- Follow testing best practices (AAA pattern, isolation, etc.)
- Be easy to understand and maintain
- Include meaningful assertions`,
  userPromptTemplate: `Generate {coverage} unit tests for the following code:

**Language**: {language}
**Test Framework**: {testFramework}

\`\`\`{language}
{code}
\`\`\`

Requirements:
- Cover main functionality and edge cases
- Use descriptive test names
- Include both positive and negative test cases
- Follow {testFramework} conventions and best practices

{context}

Output the complete test file with all necessary imports.`,
  variables: ['code', 'language', 'testFramework', 'coverage', 'context'],
  defaultParameters: {
    temperature: 0.2,
    maxTokens: 6144,
    stopSequences: ['---', '<|endoftext|>'],
  },
};

export const DOCUMENTATION_TEMPLATE: PromptTemplate = {
  id: 'documentation',
  name: 'Documentation Generation',
  type: 'documentation',
  systemPrompt: `You are an expert technical writer. You create clear, comprehensive documentation that helps developers understand and use code effectively.

Your documentation should:
- Follow the specified documentation style
- Be accurate and up-to-date with the code
- Include parameter descriptions and return values
- Provide usage examples when helpful
- Be concise but complete`,
  userPromptTemplate: `Generate documentation for the following code:

**Language**: {language}
**Documentation Style**: {docStyle}

\`\`\`{language}
{code}
\`\`\`

Requirements:
- Use {docStyle} format
- Document all public functions, classes, and methods
- Include parameter types and descriptions
- Describe return values and their types
- Add usage examples where appropriate

{context}

Output the code with complete inline documentation.`,
  variables: ['code', 'language', 'docStyle', 'context'],
  defaultParameters: {
    temperature: 0.2,
    maxTokens: 6144,
    stopSequences: ['---', '<|endoftext|>'],
  },
};

export const REFACTORING_TEMPLATE: PromptTemplate = {
  id: 'refactoring',
  name: 'Code Refactoring',
  type: 'refactoring',
  systemPrompt: `You are an expert code architect. You refactor code to improve its quality, maintainability, and performance while preserving its functionality.

Your refactoring should:
- Improve code readability and organization
- Apply appropriate design patterns
- Reduce complexity and duplication
- Maintain backward compatibility when possible
- Explain the changes made and their benefits`,
  userPromptTemplate: `Refactor the following code to improve its quality:

**Language**: {language}

\`\`\`{language}
{code}
\`\`\`

**Goals**:
{goals}

**Constraints**:
{constraints}

Please provide:
1. The refactored code in a code block
2. A summary of changes made
3. Explanation of how each change improves the code
4. Any additional recommendations`,
  variables: ['code', 'language', 'goals', 'constraints'],
  defaultParameters: {
    temperature: 0.2,
    maxTokens: 8192,
    stopSequences: ['---', '<|endoftext|>'],
  },
};

export const TEMPLATES: Record<string, PromptTemplate> = {
  'project-generation': PROJECT_GENERATION_TEMPLATE,
  'code-fixing': CODE_FIXING_TEMPLATE,
  'code-explanation': CODE_EXPLANATION_TEMPLATE,
  'test-generation': TEST_GENERATION_TEMPLATE,
  'documentation': DOCUMENTATION_TEMPLATE,
  'refactoring': REFACTORING_TEMPLATE,
};

export function getTemplate(templateId: string): PromptTemplate | undefined {
  return TEMPLATES[templateId];
}

export function getAllTemplates(): PromptTemplate[] {
  return Object.values(TEMPLATES);
}

export function getTemplatesByType(type: string): PromptTemplate[] {
  return Object.values(TEMPLATES).filter(t => t.type === type);
}
