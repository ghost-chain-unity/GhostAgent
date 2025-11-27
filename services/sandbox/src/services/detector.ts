import type { SandboxFile, SupportedLanguage } from '../types/index.js';
import type { RuntimeLanguage, RuntimeDependency } from '../runtimes/types.js';
import { RUNTIME_REGISTRY, detectRuntime as runtimeDetect, getRuntime } from '../runtimes/index.js';

export interface LanguageDetectionResult {
  language: SupportedLanguage | null;
  runtimeLanguage: RuntimeLanguage | null;
  confidence: 'high' | 'medium' | 'low';
  source: DetectionSource;
  configFile?: string;
  entryPoint?: string;
  dependencies?: RuntimeDependency[];
  features: DetectedFeatures;
}

export type DetectionSource = 
  | 'config-file'
  | 'file-extension'
  | 'shebang'
  | 'content-analysis'
  | 'fallback'
  | 'explicit';

export interface DetectedFeatures {
  hasTests: boolean;
  hasTypescript: boolean;
  hasBuildConfig: boolean;
  hasLockFile: boolean;
  hasDocumentation: boolean;
  framework?: string;
}

export interface DetectorOptions {
  preferredLanguage?: SupportedLanguage;
  fallbackLanguage?: SupportedLanguage;
  analyzeContent?: boolean;
  detectFramework?: boolean;
}

const EXTENSION_TO_LANGUAGE: Record<string, SupportedLanguage> = {
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.jsx': 'javascript',
  '.ts': 'typescript',
  '.tsx': 'typescript',
  '.mts': 'typescript',
  '.cts': 'typescript',
  '.py': 'python',
  '.pyw': 'python',
  '.pyi': 'python',
  '.go': 'go',
  '.rs': 'rust',
  '.sh': 'bash',
  '.bash': 'bash',
};

const CONFIG_FILE_PATTERNS: Array<{
  pattern: RegExp | string;
  language: SupportedLanguage;
  runtime: RuntimeLanguage;
  priority: number;
}> = [
  { pattern: 'package.json', language: 'javascript', runtime: 'nodejs', priority: 10 },
  { pattern: 'tsconfig.json', language: 'typescript', runtime: 'nodejs', priority: 11 },
  { pattern: 'requirements.txt', language: 'python', runtime: 'python', priority: 10 },
  { pattern: 'pyproject.toml', language: 'python', runtime: 'python', priority: 11 },
  { pattern: 'setup.py', language: 'python', runtime: 'python', priority: 9 },
  { pattern: 'Pipfile', language: 'python', runtime: 'python', priority: 10 },
  { pattern: 'go.mod', language: 'go', runtime: 'go', priority: 10 },
  { pattern: 'Cargo.toml', language: 'rust', runtime: 'rust', priority: 10 },
];

const FRAMEWORK_PATTERNS: Array<{
  indicator: string;
  framework: string;
  language: SupportedLanguage;
}> = [
  { indicator: '"next"', framework: 'next.js', language: 'typescript' },
  { indicator: '"nuxt"', framework: 'nuxt', language: 'typescript' },
  { indicator: '"@angular/core"', framework: 'angular', language: 'typescript' },
  { indicator: '"vue"', framework: 'vue', language: 'javascript' },
  { indicator: '"react"', framework: 'react', language: 'javascript' },
  { indicator: '"express"', framework: 'express', language: 'javascript' },
  { indicator: '"fastify"', framework: 'fastify', language: 'typescript' },
  { indicator: '"@nestjs/core"', framework: 'nestjs', language: 'typescript' },
  { indicator: 'fastapi', framework: 'fastapi', language: 'python' },
  { indicator: 'flask', framework: 'flask', language: 'python' },
  { indicator: 'django', framework: 'django', language: 'python' },
  { indicator: 'gin-gonic/gin', framework: 'gin', language: 'go' },
  { indicator: 'github.com/labstack/echo', framework: 'echo', language: 'go' },
  { indicator: 'actix-web', framework: 'actix-web', language: 'rust' },
  { indicator: 'rocket', framework: 'rocket', language: 'rust' },
  { indicator: 'axum', framework: 'axum', language: 'rust' },
];

export class LanguageDetector {
  private options: DetectorOptions;

  constructor(options: DetectorOptions = {}) {
    this.options = {
      analyzeContent: true,
      detectFramework: true,
      ...options,
    };
  }

  detect(files: SandboxFile[]): LanguageDetectionResult {
    if (this.options.preferredLanguage) {
      const runtime = this.languageToRuntime(this.options.preferredLanguage);
      return {
        language: this.options.preferredLanguage,
        runtimeLanguage: runtime,
        confidence: 'high',
        source: 'explicit',
        features: this.detectFeatures(files, this.options.preferredLanguage),
      };
    }

    const configResult = this.detectFromConfigFiles(files);
    if (configResult.language) {
      return configResult;
    }

    const extensionResult = this.detectFromExtensions(files);
    if (extensionResult.language) {
      return extensionResult;
    }

    if (this.options.analyzeContent) {
      const contentResult = this.detectFromContent(files);
      if (contentResult.language) {
        return contentResult;
      }
    }

    return this.createFallbackResult(files);
  }

  detectFromFile(file: SandboxFile): SupportedLanguage | null {
    const ext = this.getExtension(file.path);
    if (ext && EXTENSION_TO_LANGUAGE[ext]) {
      return EXTENSION_TO_LANGUAGE[ext];
    }

    const shebang = this.detectShebang(file.content);
    if (shebang) {
      return shebang;
    }

    return null;
  }

  private detectFromConfigFiles(files: SandboxFile[]): LanguageDetectionResult {
    const foundConfigs: Array<{
      file: SandboxFile;
      pattern: typeof CONFIG_FILE_PATTERNS[0];
    }> = [];

    for (const file of files) {
      const filename = file.path.split('/').pop() || file.path;
      
      for (const pattern of CONFIG_FILE_PATTERNS) {
        const matches = typeof pattern.pattern === 'string'
          ? filename === pattern.pattern
          : pattern.pattern.test(filename);
        
        if (matches) {
          foundConfigs.push({ file, pattern });
        }
      }
    }

    if (foundConfigs.length === 0) {
      return this.createEmptyResult();
    }

    foundConfigs.sort((a, b) => b.pattern.priority - a.pattern.priority);
    const best = foundConfigs[0];

    if (!best) {
      return this.createEmptyResult();
    }

    let language = best.pattern.language;
    let framework: string | undefined;
    let dependencies: RuntimeDependency[] | undefined;

    if (best.file.path.endsWith('package.json')) {
      const analysis = this.analyzePackageJson(best.file.content);
      if (analysis.hasTypescript) {
        language = 'typescript';
      }
      framework = analysis.framework;
      dependencies = analysis.dependencies;
    } else if (best.file.path.endsWith('requirements.txt')) {
      dependencies = this.parseRequirementsTxt(best.file.content);
      framework = this.detectPythonFramework(best.file.content);
    } else if (best.file.path.endsWith('pyproject.toml')) {
      framework = this.detectPythonFramework(best.file.content);
    } else if (best.file.path.endsWith('go.mod')) {
      framework = this.detectGoFramework(best.file.content);
    } else if (best.file.path.endsWith('Cargo.toml')) {
      framework = this.detectRustFramework(best.file.content);
    }

    const runtime = this.languageToRuntime(language);
    const entryPoint = runtime ? getRuntime(runtime).detectEntryPoint(files) : null;

    return {
      language,
      runtimeLanguage: runtime,
      confidence: 'high',
      source: 'config-file',
      configFile: best.file.path,
      entryPoint: entryPoint || undefined,
      dependencies,
      features: {
        ...this.detectFeatures(files, language),
        framework,
      },
    };
  }

  private detectFromExtensions(files: SandboxFile[]): LanguageDetectionResult {
    const languageCounts: Partial<Record<SupportedLanguage, number>> = {};

    for (const file of files) {
      const ext = this.getExtension(file.path);
      if (ext && EXTENSION_TO_LANGUAGE[ext]) {
        const lang = EXTENSION_TO_LANGUAGE[ext];
        languageCounts[lang] = (languageCounts[lang] || 0) + 1;
      }
    }

    const entries = Object.entries(languageCounts) as [SupportedLanguage, number][];
    if (entries.length === 0) {
      return this.createEmptyResult();
    }

    entries.sort((a, b) => b[1] - a[1]);
    const firstEntry = entries[0];

    if (!firstEntry) {
      return this.createEmptyResult();
    }

    const dominantLang = firstEntry[0];
    const hasTypescript = languageCounts.typescript && languageCounts.typescript > 0;
    
    let finalLang = dominantLang;
    if (hasTypescript && (dominantLang === 'javascript' || dominantLang === 'typescript')) {
      finalLang = 'typescript';
    }

    const runtime = this.languageToRuntime(finalLang);
    const entryPoint = runtime ? getRuntime(runtime).detectEntryPoint(files) : null;

    return {
      language: finalLang,
      runtimeLanguage: runtime,
      confidence: entries.length === 1 ? 'high' : 'medium',
      source: 'file-extension',
      entryPoint: entryPoint || undefined,
      features: this.detectFeatures(files, finalLang),
    };
  }

  private detectFromContent(files: SandboxFile[]): LanguageDetectionResult {
    for (const file of files) {
      const shebang = this.detectShebang(file.content);
      if (shebang) {
        const runtime = this.languageToRuntime(shebang);
        return {
          language: shebang,
          runtimeLanguage: runtime,
          confidence: 'medium',
          source: 'shebang',
          entryPoint: file.path,
          features: this.detectFeatures(files, shebang),
        };
      }
    }

    for (const file of files) {
      const content = file.content.slice(0, 1000);
      
      if (content.includes('package main') && content.includes('func ')) {
        return {
          language: 'go',
          runtimeLanguage: 'go',
          confidence: 'medium',
          source: 'content-analysis',
          entryPoint: file.path,
          features: this.detectFeatures(files, 'go'),
        };
      }

      if (content.includes('fn main()') && (content.includes('use std') || content.includes('let '))) {
        return {
          language: 'rust',
          runtimeLanguage: 'rust',
          confidence: 'medium',
          source: 'content-analysis',
          entryPoint: file.path,
          features: this.detectFeatures(files, 'rust'),
        };
      }

      if (content.includes('def ') && content.includes(':') && 
          (content.includes('import ') || content.includes('from '))) {
        return {
          language: 'python',
          runtimeLanguage: 'python',
          confidence: 'low',
          source: 'content-analysis',
          entryPoint: file.path,
          features: this.detectFeatures(files, 'python'),
        };
      }
    }

    return this.createEmptyResult();
  }

  private detectShebang(content: string): SupportedLanguage | null {
    const firstLine = content.split('\n')[0];
    if (!firstLine || !firstLine.startsWith('#!')) {
      return null;
    }

    if (firstLine.includes('node') || firstLine.includes('nodejs')) {
      return 'javascript';
    }
    if (firstLine.includes('python3') || firstLine.includes('python')) {
      return 'python';
    }
    if (firstLine.includes('bash') || firstLine.includes('/sh')) {
      return 'bash';
    }

    return null;
  }

  private analyzePackageJson(content: string): {
    hasTypescript: boolean;
    framework?: string;
    dependencies: RuntimeDependency[];
  } {
    try {
      const pkg = JSON.parse(content);
      const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
      
      const hasTypescript = 'typescript' in allDeps || 
                           Object.keys(allDeps).some(k => k.startsWith('@types/'));

      let framework: string | undefined;
      for (const { indicator, framework: fw } of FRAMEWORK_PATTERNS) {
        if (indicator in allDeps || content.includes(indicator)) {
          framework = fw;
          break;
        }
      }

      const dependencies: RuntimeDependency[] = [];
      for (const [name, version] of Object.entries(pkg.dependencies || {})) {
        dependencies.push({ name, version: version as string, dev: false });
      }
      for (const [name, version] of Object.entries(pkg.devDependencies || {})) {
        dependencies.push({ name, version: version as string, dev: true });
      }

      return { hasTypescript, framework, dependencies };
    } catch {
      return { hasTypescript: false, dependencies: [] };
    }
  }

  private parseRequirementsTxt(content: string): RuntimeDependency[] {
    const deps: RuntimeDependency[] = [];
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('-')) {
        continue;
      }
      const match = trimmed.match(/^([a-zA-Z0-9_-]+)(?:\[.+\])?(?:(==|>=|<=|~=)(.+))?$/);
      if (match && match[1]) {
        deps.push({ name: match[1], version: match[3] || undefined, dev: false });
      }
    }
    return deps;
  }

  private detectPythonFramework(content: string): string | undefined {
    const frameworks = ['fastapi', 'flask', 'django', 'tornado', 'aiohttp', 'starlette'];
    for (const fw of frameworks) {
      if (content.toLowerCase().includes(fw)) {
        return fw;
      }
    }
    return undefined;
  }

  private detectGoFramework(content: string): string | undefined {
    if (content.includes('gin-gonic/gin')) return 'gin';
    if (content.includes('labstack/echo')) return 'echo';
    if (content.includes('gorilla/mux')) return 'gorilla-mux';
    if (content.includes('go-chi/chi')) return 'chi';
    if (content.includes('gofiber/fiber')) return 'fiber';
    return undefined;
  }

  private detectRustFramework(content: string): string | undefined {
    if (content.includes('actix-web')) return 'actix-web';
    if (content.includes('rocket')) return 'rocket';
    if (content.includes('axum')) return 'axum';
    if (content.includes('warp')) return 'warp';
    if (content.includes('tide')) return 'tide';
    return undefined;
  }

  private detectFeatures(files: SandboxFile[], language: SupportedLanguage): DetectedFeatures {
    const filenames = files.map(f => f.path);
    
    return {
      hasTests: filenames.some(f => 
        f.includes('test') || f.includes('spec') || f.includes('__tests__')
      ),
      hasTypescript: language === 'typescript' || 
                    filenames.some(f => f.endsWith('.ts') || f.endsWith('.tsx')),
      hasBuildConfig: filenames.some(f => 
        f === 'webpack.config.js' || f === 'vite.config.ts' || 
        f === 'rollup.config.js' || f === 'tsconfig.json' ||
        f === 'Makefile' || f === 'build.gradle'
      ),
      hasLockFile: filenames.some(f =>
        f === 'package-lock.json' || f === 'yarn.lock' || 
        f === 'pnpm-lock.yaml' || f === 'Cargo.lock' ||
        f === 'go.sum' || f === 'poetry.lock' || f === 'Pipfile.lock'
      ),
      hasDocumentation: filenames.some(f =>
        f.toLowerCase().includes('readme') || f.endsWith('.md')
      ),
    };
  }

  private languageToRuntime(language: SupportedLanguage): RuntimeLanguage | null {
    const mapping: Record<SupportedLanguage, RuntimeLanguage | null> = {
      javascript: 'nodejs',
      typescript: 'nodejs',
      python: 'python',
      go: 'go',
      rust: 'rust',
      bash: null,
      shell: null,
    };
    return mapping[language];
  }

  private getExtension(path: string): string | null {
    const parts = path.split('.');
    if (parts.length < 2) return null;
    return '.' + parts.pop()!.toLowerCase();
  }

  private createEmptyResult(): LanguageDetectionResult {
    return {
      language: null,
      runtimeLanguage: null,
      confidence: 'low',
      source: 'fallback',
      features: {
        hasTests: false,
        hasTypescript: false,
        hasBuildConfig: false,
        hasLockFile: false,
        hasDocumentation: false,
      },
    };
  }

  private createFallbackResult(files: SandboxFile[]): LanguageDetectionResult {
    if (this.options.fallbackLanguage) {
      const runtime = this.languageToRuntime(this.options.fallbackLanguage);
      return {
        language: this.options.fallbackLanguage,
        runtimeLanguage: runtime,
        confidence: 'low',
        source: 'fallback',
        features: this.detectFeatures(files, this.options.fallbackLanguage),
      };
    }

    return this.createEmptyResult();
  }
}

export function detectLanguage(
  files: SandboxFile[],
  options?: DetectorOptions
): LanguageDetectionResult {
  const detector = new LanguageDetector(options);
  return detector.detect(files);
}

export function detectLanguageFromFile(file: SandboxFile): SupportedLanguage | null {
  const detector = new LanguageDetector();
  return detector.detectFromFile(file);
}

export function detectLanguageFromExtension(filename: string): SupportedLanguage | null {
  const ext = '.' + filename.split('.').pop()?.toLowerCase();
  return EXTENSION_TO_LANGUAGE[ext] || null;
}

export function suggestEntryPoint(
  files: SandboxFile[],
  language: SupportedLanguage
): string | null {
  const runtime = new LanguageDetector().detect(files).runtimeLanguage;
  if (!runtime) return null;
  
  try {
    return getRuntime(runtime).detectEntryPoint(files);
  } catch {
    return null;
  }
}

export default {
  LanguageDetector,
  detectLanguage,
  detectLanguageFromFile,
  detectLanguageFromExtension,
  suggestEntryPoint,
};
