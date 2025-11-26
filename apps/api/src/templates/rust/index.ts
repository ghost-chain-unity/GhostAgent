import { basicRustTemplate } from './basic-rust.js';
import { axumApiTemplate } from './axum-api.js';
import type { Template } from '../types.js';

export const rustTemplates: Template[] = [
  basicRustTemplate,
  axumApiTemplate,
];

export { basicRustTemplate, axumApiTemplate };
