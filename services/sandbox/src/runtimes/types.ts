import type { SupportedLanguage, ResourceLimits, SandboxFile } from '../types/index.js';

export type RuntimeLanguage = 'nodejs' | 'python' | 'go' | 'rust';

export type PackageManager = 'npm' | 'yarn' | 'pnpm' | 'pip' | 'pipenv' | 'poetry' | 'go' | 'cargo';

export interface RuntimeVersion {
  major: number;
  minor: number;
  patch: number;
  full: string;
}

export interface RuntimeDependency {
  name: string;
  version?: string;
  dev?: boolean;
}

export interface RuntimeInfo {
  language: RuntimeLanguage;
  version: RuntimeVersion;
  packageManager: PackageManager;
  packageManagerVersion?: RuntimeVersion;
  installedDependencies: RuntimeDependency[];
  availableCommands: string[];
  environmentVariables: Record<string, string>;
}

export interface RuntimeExecutionOptions {
  workspaceDir: string;
  files: SandboxFile[];
  command: string[];
  env?: Record<string, string>;
  timeout?: number;
  installDependencies?: boolean;
}

export interface RuntimeOutput {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  duration: number;
}

export interface RuntimeResult {
  success: boolean;
  output: RuntimeOutput;
  language: RuntimeLanguage;
  version: string;
  installOutput?: RuntimeOutput;
  buildOutput?: RuntimeOutput;
  errors: RuntimeError[];
  warnings: string[];
  metrics: RuntimeMetrics;
}

export interface RuntimeError {
  type: RuntimeErrorType;
  message: string;
  file?: string;
  line?: number;
  column?: number;
  stack?: string;
  suggestion?: string;
}

export type RuntimeErrorType =
  | 'syntax'
  | 'runtime'
  | 'import'
  | 'type'
  | 'dependency'
  | 'compilation'
  | 'build'
  | 'timeout'
  | 'memory'
  | 'unknown';

export interface RuntimeMetrics {
  installDuration?: number;
  buildDuration?: number;
  executionDuration: number;
  totalDuration: number;
  peakMemoryMb?: number;
}

export interface RuntimeConfig {
  language: RuntimeLanguage;
  version?: string;
  packageManager?: PackageManager;
  installTimeout?: number;
  buildTimeout?: number;
  executeTimeout?: number;
  resourceLimits?: Partial<ResourceLimits>;
  environmentVariables?: Record<string, string>;
}

export interface RuntimeResourceRecommendation {
  minMemoryMb: number;
  recommendedMemoryMb: number;
  maxMemoryMb: number;
  minCpuTimeMs: number;
  recommendedCpuTimeMs: number;
  maxCpuTimeMs: number;
  recommendedProcesses: number;
  notes: string[];
}

export interface DependencyFile {
  filename: string;
  content: string;
}

export interface Runtime {
  readonly language: RuntimeLanguage;
  readonly supportedExtensions: string[];
  readonly configFiles: string[];

  detectVersion(): Promise<RuntimeVersion | null>;

  getInfo(): Promise<RuntimeInfo>;

  parseErrors(stderr: string, stdout?: string): RuntimeError[];

  formatOutput(result: RuntimeOutput): string;

  getInstallCommand(dependencies?: RuntimeDependency[]): string[];

  getBuildCommand(entryPoint?: string): string[];

  getRunCommand(entryPoint: string, args?: string[]): string[];

  getEnvironmentVariables(): Record<string, string>;

  getResourceRecommendation(fileCount: number, hasHeavyDependencies: boolean): RuntimeResourceRecommendation;

  parseDependencyFile(content: string): RuntimeDependency[];

  generateDependencyFile(dependencies: RuntimeDependency[]): DependencyFile;

  detectEntryPoint(files: SandboxFile[]): string | null;

  validateFiles(files: SandboxFile[]): { valid: boolean; errors: string[] };
}

export interface RuntimeFactory {
  create(config: RuntimeConfig): Runtime;
  supports(language: RuntimeLanguage): boolean;
  getDefaultConfig(language: RuntimeLanguage): RuntimeConfig;
}

export interface RuntimeDetectionResult {
  language: RuntimeLanguage | null;
  confidence: 'high' | 'medium' | 'low';
  detectedFrom: 'config' | 'extension' | 'content' | 'fallback';
  configFile?: string;
  suggestedEntryPoint?: string;
}

export const RUNTIME_LANGUAGES: RuntimeLanguage[] = ['nodejs', 'python', 'go', 'rust'];

export const LANGUAGE_TO_RUNTIME: Record<SupportedLanguage, RuntimeLanguage | null> = {
  javascript: 'nodejs',
  typescript: 'nodejs',
  python: 'python',
  go: 'go',
  rust: 'rust',
  bash: null,
  shell: null,
};

export const RUNTIME_TO_SUPPORTED: Record<RuntimeLanguage, SupportedLanguage[]> = {
  nodejs: ['javascript', 'typescript'],
  python: ['python'],
  go: ['go'],
  rust: ['rust'],
};
