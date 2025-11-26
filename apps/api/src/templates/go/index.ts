import { basicGoTemplate } from './basic-go.js';
import { ginApiTemplate } from './gin-api.js';
import type { Template } from '../types.js';

export const goTemplates: Template[] = [
  basicGoTemplate,
  ginApiTemplate,
];

export { basicGoTemplate, ginApiTemplate };
