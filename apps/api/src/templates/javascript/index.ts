import { basicNodeTemplate } from './basic-node.js';
import { expressApiTemplate } from './express-api.js';
import { nextjsAppTemplate } from './nextjs-app.js';
import type { Template } from '../types.js';

export const javascriptTemplates: Template[] = [
  basicNodeTemplate,
  expressApiTemplate,
  nextjsAppTemplate,
];

export { basicNodeTemplate, expressApiTemplate, nextjsAppTemplate };
