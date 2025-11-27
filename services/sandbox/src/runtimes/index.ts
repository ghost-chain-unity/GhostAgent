import type { SandboxFile, SupportedLanguage } from '../types/index.js';
import type {
  Runtime,
  RuntimeLanguage,
  RuntimeConfig,
  RuntimeFactory,
  RuntimeDetectionResult,
  RuntimeResourceRecommendation,
  RuntimeDependency,
  PackageManager,
  RUNTIME_LANGUAGES,
  LANGUAGE_TO_RUNTIME,
  RUNTIME_TO_SUPPORTED,
} from './types.js';
import { NodeJSRuntime, createNodeJSRuntime } from './nodejs.js';
import { PythonRuntime, createPythonRuntime } from './python.js';
import { GoRuntime, createGoRuntime } from './go.js';
import { RustRuntime, createRustRuntime } from './rust.js';

export * from './types.js';
export { NodeJSRuntime, createNodeJSRuntime } from './nodejs.js';
export { PythonRuntime, createPythonRuntime } from './python.js';
export { GoRuntime, createGoRuntime } from './go.js';
export { RustRuntime, createRustRuntime } from './rust.js';

const runtimeRegistry = new Map<RuntimeLanguage, () => Runtime>([
  ['nodejs', (): Runtime => createNodeJSRuntime()],
  ['python', (): Runtime => createPythonRuntime()],
  ['go', (): Runtime => createGoRuntime()],
  ['rust', (): Runtime => createRustRuntime()],
]);

export interface RuntimeRegistryEntry {
  language: RuntimeLanguage;
  extensions: string[];
  configFiles: string[];
  factory: (config?: Partial<RuntimeConfig>) => Runtime;
}

export const RUNTIME_REGISTRY: RuntimeRegistryEntry[] = [
  {
    language: 'nodejs',
    extensions: ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx'],
    configFiles: ['package.json', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'tsconfig.json'],
    factory: (config) => createNodeJSRuntime(config?.packageManager as PackageManager),
  },
  {
    language: 'python',
    extensions: ['.py', '.pyw', '.pyi'],
    configFiles: ['requirements.txt', 'setup.py', 'pyproject.toml', 'Pipfile', 'poetry.lock'],
    factory: (config) => createPythonRuntime(config?.packageManager as PackageManager),
  },
  {
    language: 'go',
    extensions: ['.go'],
    configFiles: ['go.mod', 'go.sum', 'go.work'],
    factory: () => createGoRuntime(),
  },
  {
    language: 'rust',
    extensions: ['.rs'],
    configFiles: ['Cargo.toml', 'Cargo.lock', 'rust-toolchain', 'rust-toolchain.toml'],
    factory: () => createRustRuntime(),
  },
];

export const DEFAULT_RUNTIME_CONFIGS: Record<RuntimeLanguage, RuntimeConfig> = {
  nodejs: {
    language: 'nodejs',
    packageManager: 'npm',
    installTimeout: 60000,
    buildTimeout: 120000,
    executeTimeout: 30000,
    environmentVariables: {
      NODE_ENV: 'production',
      NODE_NO_WARNINGS: '1',
    },
  },
  python: {
    language: 'python',
    packageManager: 'pip',
    installTimeout: 120000,
    buildTimeout: 30000,
    executeTimeout: 30000,
    environmentVariables: {
      PYTHONDONTWRITEBYTECODE: '1',
      PYTHONUNBUFFERED: '1',
    },
  },
  go: {
    language: 'go',
    packageManager: 'go',
    installTimeout: 120000,
    buildTimeout: 180000,
    executeTimeout: 60000,
    environmentVariables: {
      GO111MODULE: 'on',
      CGO_ENABLED: '0',
    },
  },
  rust: {
    language: 'rust',
    packageManager: 'cargo',
    installTimeout: 180000,
    buildTimeout: 300000,
    executeTimeout: 60000,
    environmentVariables: {
      CARGO_INCREMENTAL: '0',
      RUST_BACKTRACE: '1',
    },
  },
};

export function getRuntime(language: RuntimeLanguage): Runtime {
  const factory = runtimeRegistry.get(language);
  if (!factory) {
    throw new Error(`Unsupported runtime language: ${language}`);
  }
  return factory();
}

export function createRuntime(config: RuntimeConfig): Runtime {
  const entry = RUNTIME_REGISTRY.find(r => r.language === config.language);
  if (!entry) {
    throw new Error(`Unsupported runtime language: ${config.language}`);
  }
  return entry.factory(config);
}

export function getRuntimeForSupportedLanguage(language: SupportedLanguage): Runtime | null {
  const mapping: Record<SupportedLanguage, RuntimeLanguage | null> = {
    javascript: 'nodejs',
    typescript: 'nodejs',
    python: 'python',
    go: 'go',
    rust: 'rust',
    bash: null,
    shell: null,
  };

  const runtimeLang = mapping[language];
  if (!runtimeLang) {
    return null;
  }

  return getRuntime(runtimeLang);
}

export function getSupportedLanguages(): RuntimeLanguage[] {
  return Array.from(runtimeRegistry.keys());
}

export function isRuntimeSupported(language: string): language is RuntimeLanguage {
  return runtimeRegistry.has(language as RuntimeLanguage);
}

export function detectRuntimeFromExtension(filename: string): RuntimeLanguage | null {
  const ext = '.' + filename.split('.').pop()?.toLowerCase();
  
  for (const entry of RUNTIME_REGISTRY) {
    if (entry.extensions.includes(ext)) {
      return entry.language;
    }
  }
  
  return null;
}

export function detectRuntimeFromConfigFile(filename: string): RuntimeLanguage | null {
  const baseName = filename.split('/').pop() || filename;
  
  for (const entry of RUNTIME_REGISTRY) {
    if (entry.configFiles.includes(baseName)) {
      return entry.language;
    }
  }
  
  return null;
}

export function detectRuntime(files: SandboxFile[]): RuntimeDetectionResult {
  for (const file of files) {
    const filename = file.path.split('/').pop() || file.path;
    const runtime = detectRuntimeFromConfigFile(filename);
    if (runtime) {
      return {
        language: runtime,
        confidence: 'high',
        detectedFrom: 'config',
        configFile: filename,
        suggestedEntryPoint: getRuntime(runtime).detectEntryPoint(files) || undefined,
      };
    }
  }

  const extensionCounts: Partial<Record<RuntimeLanguage, number>> = {};
  
  for (const file of files) {
    const runtime = detectRuntimeFromExtension(file.path);
    if (runtime) {
      extensionCounts[runtime] = (extensionCounts[runtime] || 0) + 1;
    }
  }

  const entries = Object.entries(extensionCounts) as [RuntimeLanguage, number][];
  if (entries.length > 0) {
    entries.sort((a, b) => b[1] - a[1]);
    const firstEntry = entries[0];
    if (firstEntry) {
      const dominantRuntime = firstEntry[0];
      return {
        language: dominantRuntime,
        confidence: entries.length === 1 ? 'high' : 'medium',
        detectedFrom: 'extension',
        suggestedEntryPoint: getRuntime(dominantRuntime).detectEntryPoint(files) || undefined,
      };
    }
  }

  return {
    language: null,
    confidence: 'low',
    detectedFrom: 'fallback',
  };
}

export function getDefaultConfig(language: RuntimeLanguage): RuntimeConfig {
  const config = DEFAULT_RUNTIME_CONFIGS[language];
  if (!config) {
    throw new Error(`No default config for language: ${language}`);
  }
  return { ...config };
}

export function mergeRuntimeConfigs(
  base: RuntimeConfig,
  overrides: Partial<RuntimeConfig>
): RuntimeConfig {
  return {
    ...base,
    ...overrides,
    environmentVariables: {
      ...base.environmentVariables,
      ...overrides.environmentVariables,
    },
    resourceLimits: overrides.resourceLimits 
      ? { ...base.resourceLimits, ...overrides.resourceLimits }
      : base.resourceLimits,
  };
}

export async function getAllRuntimeVersions(): Promise<Record<RuntimeLanguage, string | null>> {
  const versions: Record<RuntimeLanguage, string | null> = {
    nodejs: null,
    python: null,
    go: null,
    rust: null,
  };

  const promises = getSupportedLanguages().map(async (lang) => {
    try {
      const runtime = getRuntime(lang);
      const version = await runtime.detectVersion();
      versions[lang] = version?.full || null;
    } catch {
      versions[lang] = null;
    }
  });

  await Promise.all(promises);
  return versions;
}

export function getResourceRecommendation(
  language: RuntimeLanguage,
  fileCount: number,
  hasHeavyDependencies: boolean
): RuntimeResourceRecommendation {
  const runtime = getRuntime(language);
  return runtime.getResourceRecommendation(fileCount, hasHeavyDependencies);
}

export function hasHeavyDependencies(
  language: RuntimeLanguage,
  dependencies: RuntimeDependency[]
): boolean {
  const heavyDeps: Record<RuntimeLanguage, string[]> = {
    nodejs: [
      'typescript', 'webpack', 'vite', 'esbuild', 'next', 'nuxt',
      '@angular/core', 'prisma', '@prisma/client', 'puppeteer',
      'playwright', 'electron', 'react-native',
    ],
    python: [
      'numpy', 'pandas', 'scipy', 'tensorflow', 'torch', 'pytorch',
      'scikit-learn', 'matplotlib', 'opencv-python', 'keras',
      'transformers', 'xgboost', 'lightgbm',
    ],
    go: [
      'k8s.io/client-go', 'github.com/ethereum/go-ethereum',
      'github.com/hashicorp/terraform', 'github.com/prometheus/prometheus',
    ],
    rust: [
      'tokio', 'serde', 'diesel', 'actix-web', 'rocket', 'wasm-bindgen',
      'nalgebra', 'ndarray', 'rustls', 'hyper',
    ],
  };

  const heavyList = heavyDeps[language] || [];
  return dependencies.some(dep => 
    heavyList.some(heavy => dep.name.includes(heavy))
  );
}

export const runtimeFactory: RuntimeFactory = {
  create: createRuntime,
  supports: isRuntimeSupported,
  getDefaultConfig,
};

export default {
  getRuntime,
  createRuntime,
  getRuntimeForSupportedLanguage,
  getSupportedLanguages,
  isRuntimeSupported,
  detectRuntime,
  detectRuntimeFromExtension,
  detectRuntimeFromConfigFile,
  getDefaultConfig,
  mergeRuntimeConfigs,
  getAllRuntimeVersions,
  getResourceRecommendation,
  hasHeavyDependencies,
  runtimeFactory,
  RUNTIME_REGISTRY,
  DEFAULT_RUNTIME_CONFIGS,
};
