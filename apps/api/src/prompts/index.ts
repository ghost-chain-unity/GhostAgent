/**
 * Prompt templates for different code generation use cases
 * Designed for TGI with different models and complexity levels
 */

export const PROMPTS = {
  /**
   * Basic project generation prompt
   * Works well with all models
   */
  generateProject: `You are an expert software engineer. Generate a complete, production-ready project based on the following description:

Description: {description}

Requirements:
- Language: {language}
- Framework: {framework}
- Include all necessary files (code, config, README, tests, .gitignore)
- Follow best practices and modern conventions
- Add helpful comments
- Ensure code is runnable and well-structured
- Include error handling and basic validation
- Use appropriate package managers and configurations
{extraRequirements}

Generate the project as valid JSON with this exact structure:
{
  "files": [
    {
      "path": "src/index.{ext}",
      "content": "// file content here",
      "language": "{language}"
    },
    {
      "path": "package.json",
      "content": "{ }",
      "language": "json"
    }
  ]
}

Ensure all file contents are valid and properly formatted.`,

  /**
   * Simplified prompt for quick generation
   */
  generateSimple: `Generate a simple {language} project for: {description}

Create files in JSON format:
{
  "files": [
    {"path": "main.{ext}", "content": "...", "language": "{language}"},
    {"path": "README.md", "content": "...", "language": "markdown"}
  ]
}`,

  /**
   * Complex project with architecture details
   */
  generateComplex: `You are a senior architect. Design and generate a production-grade {language} application.

Specification: {description}

Requirements:
- Full project structure with separation of concerns
- Comprehensive error handling and logging
- Unit tests and integration tests
- Scalable architecture ready for {complexity}
- Security best practices (input validation, auth patterns)
- Performance optimizations
- Complete documentation and examples
- Configuration management
- Deployment-ready (Docker, CI/CD configs)

Provide all files as valid JSON.`,

  /**
   * Code fixing prompt
   */
  fixCode: `You are an expert code reviewer and fixer. Fix the issues in this {language} code:

Issues to fix: {issues}
Context: {context}

Original code:
\`\`\`
{code}
\`\`\`

Provide the fixed version that:
- Resolves all stated issues
- Maintains the original functionality
- Follows {language} best practices
- Includes explanatory comments for changes
- Is production-ready

Return as valid JSON with single file entry.`,

  /**
   * Code explanation prompt
   */
  explainCode: `Explain this {language} code and suggest improvements:

\`\`\`{language}
{code}
\`\`\`

Provide:
1. What this code does
2. Key design patterns used
3. Potential issues or improvements
4. Refactored version if needed`,

  /**
   * Template and boilerplate generation
   */
  generateTemplate: `Generate a reusable {language} template for {templateType} projects.

The template should:
- Follow industry best practices
- Include common configurations
- Have clear extension points
- Include a README explaining usage
- Be production-ready

Target use case: {useCase}

Provide as JSON with multiple files.`,
};

/**
 * Build a prompt by filling in variables
 */
export function buildPrompt(
  template: string,
  variables: Record<string, string>
): string {
  let prompt = template;

  // Replace all {variable} placeholders
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`\\{${key}\\}`, 'g');
    prompt = prompt.replace(regex, value || '');
  }

  // Remove any unfilled placeholders
  prompt = prompt.replace(/\{[^}]+\}/g, '');

  return prompt.trim();
}

/**
 * System prompts for model instruction
 */
export const SYSTEM_PROMPTS = {
  coder: `You are an expert software engineer with deep knowledge of multiple programming languages and frameworks. 
Your task is to generate high-quality, production-ready code that follows best practices.
Always ensure code is:
- Correct and runnable
- Well-commented and documented
- Following language conventions
- Secure and performant
- Tested where applicable`,

  architect: `You are a solution architect specializing in scalable system design.
When generating code or architectures, prioritize:
- Scalability and performance
- Security and compliance
- Maintainability and clarity
- Best practices and patterns
- Production readiness`,

  assistant: `You are a helpful coding assistant that generates clean, understandable code.
Focus on:
- Clear, readable code
- Following standard practices
- Providing good examples
- Explaining your decisions
- Making code maintainable`,
};

/**
 * Context window management
 */
export interface ContextWindow {
  maxTokens: number;
  reserved: number; // Tokens reserved for response

  getAvailable(): number;
  getMaxResponse(): number;
}

export function createContextWindow(
  maxTokens: number = 8192,
  reservedTokens: number = 2000
): ContextWindow {
  return {
    maxTokens,
    reserved: reservedTokens,

    getAvailable(): number {
      return this.maxTokens - this.reserved;
    },

    getMaxResponse(): number {
      return this.reserved;
    },
  };
}

/**
 * Few-shot examples for prompt engineering
 */
export const EXAMPLES = {
  simpleNodeApp: `User: "Create a simple Node.js Express app"
Generated response:
{
  "files": [
    {
      "path": "server.js",
      "content": "const express = require('express');\\nconst app = express();\\napp.listen(3000);",
      "language": "javascript"
    }
  ]
}`,

  pythonCli: `User: "Make a Python CLI tool for file processing"
Generated response:
{
  "files": [
    {
      "path": "cli.py",
      "content": "import click\\n@click.command()\\ndef main(): pass",
      "language": "python"
    }
  ]
}`,
};

/**
 * Prompt optimization utilities
 */
export function optimizePrompt(
  prompt: string,
  maxLength: number = 2000
): string {
  // Remove excessive whitespace
  prompt = prompt.replace(/\s+/g, ' ').trim();

  // If too long, truncate intelligently
  if (prompt.length > maxLength) {
    prompt = prompt.substring(0, maxLength).trim() + '...';
  }

  return prompt;
}

/**
 * Validate user prompt
 */
export function validatePrompt(prompt: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!prompt || prompt.trim().length === 0) {
    errors.push('Prompt cannot be empty');
  }

  if (prompt.length < 5) {
    errors.push('Prompt is too short (minimum 5 characters)');
  }

  if (prompt.length > 2000) {
    errors.push('Prompt is too long (maximum 2000 characters)');
  }

  // Check for malicious patterns
  const maliciousPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+=/i,
  ];

  for (const pattern of maliciousPatterns) {
    if (pattern.test(prompt)) {
      errors.push('Prompt contains suspicious content');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
