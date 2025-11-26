import { javascriptTemplates } from './javascript/index.js';
import { typescriptTemplates } from './typescript/index.js';
import { pythonTemplates } from './python/index.js';
import { goTemplates } from './go/index.js';
import { rustTemplates } from './rust/index.js';
import type { 
  Template, 
  TemplateMetadata, 
  TemplateLanguage, 
  TemplateFramework,
  ListTemplatesQuery 
} from './types.js';

export * from './types.js';
export * from './loader.js';

export const allTemplates: Template[] = [
  ...javascriptTemplates,
  ...typescriptTemplates,
  ...pythonTemplates,
  ...goTemplates,
  ...rustTemplates,
];

export const templateRegistry: Map<string, Template> = new Map(
  allTemplates.map(template => [template.id, template])
);

export function getTemplate(id: string): Template | undefined {
  return templateRegistry.get(id);
}

export function getTemplateMetadata(template: Template): TemplateMetadata {
  return {
    id: template.id,
    name: template.name,
    description: template.description,
    language: template.language,
    framework: template.framework,
    version: template.version,
    tags: template.tags,
  };
}

export function listTemplates(query?: ListTemplatesQuery): TemplateMetadata[] {
  let templates = allTemplates;

  if (query?.language) {
    templates = templates.filter(t => t.language === query.language);
  }

  if (query?.framework) {
    templates = templates.filter(t => t.framework === query.framework);
  }

  if (query?.tag) {
    const tag = query.tag;
    templates = templates.filter(t => t.tags.includes(tag));
  }

  return templates.map(getTemplateMetadata);
}

export function getTemplatesByLanguage(language: TemplateLanguage): Template[] {
  return allTemplates.filter(t => t.language === language);
}

export function getTemplatesByFramework(framework: TemplateFramework): Template[] {
  return allTemplates.filter(t => t.framework === framework);
}

export function getTemplatesByTag(tag: string): Template[] {
  return allTemplates.filter(t => t.tags.includes(tag));
}

export function searchTemplates(searchTerm: string): TemplateMetadata[] {
  const term = searchTerm.toLowerCase();
  
  return allTemplates
    .filter(t => 
      t.name.toLowerCase().includes(term) ||
      t.description.toLowerCase().includes(term) ||
      t.tags.some(tag => tag.toLowerCase().includes(term)) ||
      t.language.toLowerCase().includes(term) ||
      t.framework.toLowerCase().includes(term)
    )
    .map(getTemplateMetadata);
}

export function getAllLanguages(): TemplateLanguage[] {
  return [...new Set(allTemplates.map(t => t.language))];
}

export function getAllFrameworks(): TemplateFramework[] {
  return [...new Set(allTemplates.map(t => t.framework))];
}

export function getAllTags(): string[] {
  return [...new Set(allTemplates.flatMap(t => t.tags))];
}

export { javascriptTemplates, typescriptTemplates, pythonTemplates, goTemplates, rustTemplates };
