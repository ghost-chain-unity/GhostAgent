import { basicPythonTemplate } from './basic-python.js';
import { fastapiTemplate } from './fastapi.js';
import { flaskTemplate } from './flask.js';
import type { Template } from '../types.js';

export const pythonTemplates: Template[] = [
  basicPythonTemplate,
  fastapiTemplate,
  flaskTemplate,
];

export { basicPythonTemplate, fastapiTemplate, flaskTemplate };
