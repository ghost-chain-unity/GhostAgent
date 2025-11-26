import type { 
  Template, 
  TemplateFile, 
  TemplateVariables, 
  TemplateOptions,
  RenderedTemplate 
} from './types.js';

const VARIABLE_PATTERN = /\{\{(\w+)\}\}/g;

export function renderContent(content: string, variables: TemplateVariables): string {
  return content.replace(VARIABLE_PATTERN, (match, variableName) => {
    if (variableName in variables) {
      return variables[variableName];
    }
    return match;
  });
}

export function renderFile(file: TemplateFile, variables: TemplateVariables): TemplateFile {
  return {
    path: renderContent(file.path, variables),
    content: renderContent(file.content, variables),
    executable: file.executable,
  };
}

export function renderTemplate(
  template: Template,
  variables: TemplateVariables,
  options: TemplateOptions = {}
): RenderedTemplate {
  const defaultVariables: TemplateVariables = {
    projectName: variables.projectName || 'my-project',
    description: variables.description || 'A new project',
    author: variables.author || options.author || 'Ghost Agent',
  };

  const renderedFiles: TemplateFile[] = template.files.map(file => 
    renderFile(file, defaultVariables)
  );

  if (options.includeTests && template.optionalFiles?.tests) {
    renderedFiles.push(
      ...template.optionalFiles.tests.map(file => renderFile(file, defaultVariables))
    );
  }

  if (options.includeReadme && template.optionalFiles?.readme) {
    renderedFiles.push(
      ...template.optionalFiles.readme.map(file => renderFile(file, defaultVariables))
    );
  }

  if (options.includeDocker && template.optionalFiles?.docker) {
    renderedFiles.push(
      ...template.optionalFiles.docker.map(file => renderFile(file, defaultVariables))
    );
  }

  if (options.includeCi && template.optionalFiles?.ci) {
    renderedFiles.push(
      ...template.optionalFiles.ci.map(file => renderFile(file, defaultVariables))
    );
  }

  return {
    id: template.id,
    name: template.name,
    language: template.language,
    framework: template.framework,
    files: renderedFiles,
  };
}

export function validateVariables(variables: TemplateVariables): string[] {
  const errors: string[] = [];

  if (!variables.projectName) {
    errors.push('projectName is required');
  } else if (!/^[a-z0-9-_]+$/i.test(variables.projectName)) {
    errors.push('projectName must contain only alphanumeric characters, hyphens, and underscores');
  }

  if (variables.projectName && variables.projectName.length > 100) {
    errors.push('projectName must be 100 characters or less');
  }

  if (variables.description && variables.description.length > 500) {
    errors.push('description must be 500 characters or less');
  }

  return errors;
}

export function getTemplateStats(template: Template, options: TemplateOptions = {}): {
  totalFiles: number;
  hasTests: boolean;
  hasReadme: boolean;
  hasDocker: boolean;
  hasCi: boolean;
} {
  let totalFiles = template.files.length;

  const hasTests = !!template.optionalFiles?.tests?.length;
  const hasReadme = !!template.optionalFiles?.readme?.length;
  const hasDocker = !!template.optionalFiles?.docker?.length;
  const hasCi = !!template.optionalFiles?.ci?.length;

  if (options.includeTests && hasTests) {
    totalFiles += template.optionalFiles!.tests!.length;
  }
  if (options.includeReadme && hasReadme) {
    totalFiles += template.optionalFiles!.readme!.length;
  }
  if (options.includeDocker && hasDocker) {
    totalFiles += template.optionalFiles!.docker!.length;
  }
  if (options.includeCi && hasCi) {
    totalFiles += template.optionalFiles!.ci!.length;
  }

  return { totalFiles, hasTests, hasReadme, hasDocker, hasCi };
}
