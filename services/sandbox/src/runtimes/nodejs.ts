import { execa } from 'execa';
import type {
  Runtime,
  RuntimeLanguage,
  RuntimeVersion,
  RuntimeInfo,
  RuntimeOutput,
  RuntimeError,
  RuntimeErrorType,
  RuntimeDependency,
  RuntimeResourceRecommendation,
  DependencyFile,
  PackageManager,
} from './types.js';
import type { SandboxFile } from '../types/index.js';

export class NodeJSRuntime implements Runtime {
  readonly language: RuntimeLanguage = 'nodejs';
  readonly supportedExtensions = ['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx'];
  readonly configFiles = ['package.json', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'tsconfig.json'];

  private packageManager: PackageManager = 'npm';

  constructor(packageManager: PackageManager = 'npm') {
    if (['npm', 'yarn', 'pnpm'].includes(packageManager)) {
      this.packageManager = packageManager;
    }
  }

  async detectVersion(): Promise<RuntimeVersion | null> {
    try {
      const { stdout } = await execa('node', ['--version'], { timeout: 5000 });
      const match = stdout.trim().match(/^v?(\d+)\.(\d+)\.(\d+)/);
      if (match && match[1] && match[2] && match[3]) {
        return {
          major: parseInt(match[1], 10),
          minor: parseInt(match[2], 10),
          patch: parseInt(match[3], 10),
          full: stdout.trim().replace(/^v/, ''),
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  async getInfo(): Promise<RuntimeInfo> {
    const version = await this.detectVersion();
    let pmVersion: RuntimeVersion | undefined;

    try {
      const pmCommand = this.packageManager;
      const { stdout } = await execa(pmCommand, ['--version'], { timeout: 5000 });
      const match = stdout.trim().match(/^(\d+)\.(\d+)\.(\d+)/);
      if (match && match[1] && match[2] && match[3]) {
        pmVersion = {
          major: parseInt(match[1], 10),
          minor: parseInt(match[2], 10),
          patch: parseInt(match[3], 10),
          full: stdout.trim(),
        };
      }
    } catch {
    }

    return {
      language: this.language,
      version: version || { major: 0, minor: 0, patch: 0, full: 'unknown' },
      packageManager: this.packageManager,
      packageManagerVersion: pmVersion,
      installedDependencies: [],
      availableCommands: ['node', 'npm', 'npx', 'yarn', 'pnpm'],
      environmentVariables: this.getEnvironmentVariables(),
    };
  }

  parseErrors(stderr: string, stdout?: string): RuntimeError[] {
    const errors: RuntimeError[] = [];
    const combinedOutput = `${stdout || ''}\n${stderr}`;

    const syntaxMatch = combinedOutput.match(/SyntaxError: (.+?)(?:\n|$)/);
    if (syntaxMatch && syntaxMatch[1]) {
      const locationMatch = combinedOutput.match(/at (.+?):(\d+):(\d+)/);
      errors.push({
        type: 'syntax',
        message: syntaxMatch[1],
        file: locationMatch?.[1],
        line: locationMatch?.[2] ? parseInt(locationMatch[2], 10) : undefined,
        column: locationMatch?.[3] ? parseInt(locationMatch[3], 10) : undefined,
        suggestion: 'Check for missing brackets, parentheses, or incorrect syntax',
      });
    }

    const typeMatch = combinedOutput.match(/TypeError: (.+?)(?:\n|$)/);
    if (typeMatch && typeMatch[1]) {
      errors.push({
        type: 'type',
        message: typeMatch[1],
        suggestion: 'Verify the types of values being used in operations',
      });
    }

    const refMatch = combinedOutput.match(/ReferenceError: (.+?)(?:\n|$)/);
    if (refMatch && refMatch[1]) {
      errors.push({
        type: 'runtime',
        message: refMatch[1],
        suggestion: 'Make sure the variable or function is defined before use',
      });
    }

    const moduleMatch = combinedOutput.match(/Cannot find module '(.+?)'/);
    if (moduleMatch && moduleMatch[1]) {
      errors.push({
        type: 'import',
        message: `Cannot find module '${moduleMatch[1]}'`,
        suggestion: `Run '${this.packageManager} install ${moduleMatch[1]}' to install the missing dependency`,
      });
    }

    const esbuildMatch = combinedOutput.match(/error: (.+?)\n.*?(\d+) \│/s);
    if (esbuildMatch && esbuildMatch[1] && esbuildMatch[2]) {
      errors.push({
        type: 'build',
        message: esbuildMatch[1],
        line: parseInt(esbuildMatch[2], 10),
      });
    }

    const tsMatch = combinedOutput.match(/error TS(\d+): (.+?)(?:\n|$)/g);
    if (tsMatch) {
      for (const match of tsMatch) {
        const details = match.match(/error TS(\d+): (.+?)(?:\n|$)/);
        if (details && details[1] && details[2]) {
          errors.push({
            type: 'type',
            message: `TS${details[1]}: ${details[2]}`,
          });
        }
      }
    }

    if (errors.length === 0 && stderr.trim()) {
      const stackMatch = stderr.match(/at (.+?)\s+\((.+?):(\d+):(\d+)\)/);
      errors.push({
        type: 'unknown',
        message: stderr.split('\n')[0] || 'Unknown error',
        file: stackMatch?.[2],
        line: stackMatch?.[3] ? parseInt(stackMatch[3], 10) : undefined,
        column: stackMatch?.[4] ? parseInt(stackMatch[4], 10) : undefined,
        stack: stderr,
      });
    }

    return errors;
  }

  formatOutput(result: RuntimeOutput): string {
    const parts: string[] = [];

    if (result.stdout) {
      parts.push(`=== stdout ===\n${result.stdout}`);
    }

    if (result.stderr) {
      parts.push(`=== stderr ===\n${result.stderr}`);
    }

    parts.push(`=== exit code: ${result.exitCode ?? 'null'} ===`);
    parts.push(`=== duration: ${result.duration}ms ===`);

    return parts.join('\n\n');
  }

  getInstallCommand(dependencies?: RuntimeDependency[]): string[] {
    if (!dependencies || dependencies.length === 0) {
      switch (this.packageManager) {
        case 'yarn':
          return ['yarn', 'install', '--frozen-lockfile', '--non-interactive'];
        case 'pnpm':
          return ['pnpm', 'install', '--frozen-lockfile'];
        default:
          return ['npm', 'ci', '--no-audit', '--no-fund'];
      }
    }

    const prodDeps = dependencies.filter(d => !d.dev).map(d => d.version ? `${d.name}@${d.version}` : d.name);
    const devDeps = dependencies.filter(d => d.dev).map(d => d.version ? `${d.name}@${d.version}` : d.name);

    switch (this.packageManager) {
      case 'yarn':
        if (prodDeps.length > 0) {
          return ['yarn', 'add', ...prodDeps];
        }
        if (devDeps.length > 0) {
          return ['yarn', 'add', '--dev', ...devDeps];
        }
        return ['yarn', 'install'];
      case 'pnpm':
        if (prodDeps.length > 0) {
          return ['pnpm', 'add', ...prodDeps];
        }
        if (devDeps.length > 0) {
          return ['pnpm', 'add', '-D', ...devDeps];
        }
        return ['pnpm', 'install'];
      default:
        if (prodDeps.length > 0) {
          return ['npm', 'install', ...prodDeps];
        }
        if (devDeps.length > 0) {
          return ['npm', 'install', '--save-dev', ...devDeps];
        }
        return ['npm', 'install'];
    }
  }

  getBuildCommand(entryPoint?: string): string[] {
    const ext = entryPoint?.split('.').pop();
    if (ext === 'ts' || ext === 'tsx') {
      return ['npx', 'tsc', '--noEmit'];
    }
    return [];
  }

  getRunCommand(entryPoint: string, args: string[] = []): string[] {
    const ext = entryPoint.split('.').pop();

    if (ext === 'ts' || ext === 'tsx') {
      return ['npx', 'tsx', entryPoint, ...args];
    }

    return ['node', entryPoint, ...args];
  }

  getEnvironmentVariables(): Record<string, string> {
    return {
      NODE_ENV: 'production',
      NODE_NO_WARNINGS: '1',
      NO_COLOR: '1',
      FORCE_COLOR: '0',
      npm_config_update_notifier: 'false',
      npm_config_fund: 'false',
      npm_config_audit: 'false',
    };
  }

  getResourceRecommendation(fileCount: number, hasHeavyDependencies: boolean): RuntimeResourceRecommendation {
    const baseMemory = 128;
    const perFileMb = 2;
    const heavyDepsMultiplier = hasHeavyDependencies ? 2 : 1;

    const recommendedMemory = Math.min(
      (baseMemory + fileCount * perFileMb) * heavyDepsMultiplier,
      1024
    );

    return {
      minMemoryMb: 64,
      recommendedMemoryMb: recommendedMemory,
      maxMemoryMb: 1024,
      minCpuTimeMs: 5000,
      recommendedCpuTimeMs: hasHeavyDependencies ? 60000 : 30000,
      maxCpuTimeMs: 120000,
      recommendedProcesses: 10,
      notes: [
        'Node.js has built-in memory limits via --max-old-space-size',
        hasHeavyDependencies ? 'Heavy dependencies detected - increased resource allocation' : '',
        'TypeScript files require additional compilation time',
      ].filter(Boolean),
    };
  }

  parseDependencyFile(content: string): RuntimeDependency[] {
    try {
      const pkg = JSON.parse(content);
      const deps: RuntimeDependency[] = [];

      if (pkg.dependencies) {
        for (const [name, version] of Object.entries(pkg.dependencies)) {
          deps.push({ name, version: version as string, dev: false });
        }
      }

      if (pkg.devDependencies) {
        for (const [name, version] of Object.entries(pkg.devDependencies)) {
          deps.push({ name, version: version as string, dev: true });
        }
      }

      return deps;
    } catch {
      return [];
    }
  }

  generateDependencyFile(dependencies: RuntimeDependency[]): DependencyFile {
    const pkg: Record<string, unknown> = {
      name: 'sandbox-project',
      version: '1.0.0',
      type: 'module',
      dependencies: {} as Record<string, string>,
      devDependencies: {} as Record<string, string>,
    };

    for (const dep of dependencies) {
      const version = dep.version || 'latest';
      if (dep.dev) {
        (pkg.devDependencies as Record<string, string>)[dep.name] = version;
      } else {
        (pkg.dependencies as Record<string, string>)[dep.name] = version;
      }
    }

    return {
      filename: 'package.json',
      content: JSON.stringify(pkg, null, 2),
    };
  }

  detectEntryPoint(files: SandboxFile[]): string | null {
    const hasPackageJson = files.find(f => f.path === 'package.json');
    if (hasPackageJson) {
      try {
        const pkg = JSON.parse(hasPackageJson.content);
        if (pkg.main) return pkg.main;
        if (pkg.scripts?.start) {
          const match = pkg.scripts.start.match(/(?:node|tsx?)\s+(.+\.(?:js|ts|mjs|cjs))/);
          if (match) return match[1];
        }
      } catch {
      }
    }

    const entryPoints = [
      'index.ts',
      'index.js',
      'main.ts',
      'main.js',
      'src/index.ts',
      'src/index.js',
      'src/main.ts',
      'src/main.js',
      'app.ts',
      'app.js',
      'server.ts',
      'server.js',
    ];

    for (const entry of entryPoints) {
      if (files.some(f => f.path === entry)) {
        return entry;
      }
    }

    const jsFile = files.find(f => 
      this.supportedExtensions.some(ext => f.path.endsWith(ext))
    );
    return jsFile?.path || null;
  }

  validateFiles(files: SandboxFile[]): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    const relevantFiles = files.filter(f =>
      this.supportedExtensions.some(ext => f.path.endsWith(ext)) ||
      this.configFiles.some(cfg => f.path.endsWith(cfg))
    );

    if (relevantFiles.length === 0) {
      errors.push('No JavaScript or TypeScript files found');
    }

    const hasPackageJson = files.some(f => f.path === 'package.json' || f.path.endsWith('/package.json'));
    if (hasPackageJson) {
      const pkgFile = files.find(f => f.path === 'package.json' || f.path.endsWith('/package.json'));
      if (pkgFile) {
        try {
          JSON.parse(pkgFile.content);
        } catch {
          errors.push('Invalid package.json: not valid JSON');
        }
      }
    }

    const tsFiles = files.filter(f => f.path.endsWith('.ts') || f.path.endsWith('.tsx'));
    if (tsFiles.length > 0) {
      const hasTsConfig = files.some(f => f.path === 'tsconfig.json' || f.path.endsWith('/tsconfig.json'));
      if (!hasTsConfig) {
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

export function createNodeJSRuntime(packageManager?: PackageManager): NodeJSRuntime {
  return new NodeJSRuntime(packageManager);
}
