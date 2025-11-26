import { typescriptLibTemplate } from './typescript-lib.js';
import { fastifyApiTemplate } from './fastify-api.js';
import { nestjsApiTemplate } from './nestjs-api.js';
import type { Template } from '../types.js';

export const typescriptTemplates: Template[] = [
  typescriptLibTemplate,
  fastifyApiTemplate,
  nestjsApiTemplate,
];

export { typescriptLibTemplate, fastifyApiTemplate, nestjsApiTemplate };
