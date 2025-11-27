import { execa } from 'execa';
import type {
  Runtime,
  RuntimeLanguage,
  RuntimeVersion,
  RuntimeInfo,
  RuntimeOutput,
  RuntimeError,
  RuntimeDependency,
  RuntimeResourceRecommendation,
  DependencyFile,
  PackageManager,
} from './types.js';
import type { SandboxFile } from '../types/index.js';

export class GoRuntime implements Runtime {
  readonly language: RuntimeLanguage = 'go';
  readonly supportedExtensions = ['.go'];
  readonly configFiles = ['go.mod', 'go.sum', 'go.work'];

  private readonly packageManager: PackageManager = 'go';

  async detectVersion(): Promise<RuntimeVersion | null> {
    try {
      const { stdout } = await execa('go', ['version'], { timeout: 5000 });
      const match = stdout.match(/go(\d+)\.(\d+)(?:\.(\d+))?/);
      if (match && match[1] && match[2]) {
        return {
          major: parseInt(match[1], 10),
          minor: parseInt(match[2], 10),
          patch: parseInt(match[3] || '0', 10),
          full: `${match[1]}.${match[2]}${match[3] ? '.' + match[3] : ''}`,
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  async getInfo(): Promise<RuntimeInfo> {
    const version = await this.detectVersion();

    return {
      language: this.language,
      version: version || { major: 0, minor: 0, patch: 0, full: 'unknown' },
      packageManager: this.packageManager,
      installedDependencies: [],
      availableCommands: ['go', 'gofmt', 'go build', 'go run', 'go test', 'go mod'],
      environmentVariables: this.getEnvironmentVariables(),
    };
  }

  parseErrors(stderr: string, stdout?: string): RuntimeError[] {
    const errors: RuntimeError[] = [];
    const combinedOutput = `${stdout || ''}\n${stderr}`;

    const compileMatch = combinedOutput.matchAll(/(.+\.go):(\d+):(\d+): (.+?)(?:\n|$)/g);
    for (const match of compileMatch) {
      const message = match[4];
      if (!message || !match[1] || !match[2] || !match[3]) continue;
      
      let type: RuntimeError['type'] = 'compilation';
      let suggestion: string | undefined;

      if (message.includes('undefined:')) {
        type = 'runtime';
        const varMatch = message.match(/undefined: (\w+)/);
        if (varMatch && varMatch[1]) {
          suggestion = `Make sure '${varMatch[1]}' is defined or imported`;
        }
      } else if (message.includes('cannot find package') || message.includes('no required module')) {
        type = 'import';
        suggestion = "Run 'go mod tidy' to fetch missing dependencies";
      } else if (message.includes('syntax error')) {
        type = 'syntax';
        suggestion = 'Check for missing brackets, parentheses, or incorrect syntax';
      } else if (message.includes('type') || message.includes('cannot use') || message.includes('incompatible')) {
        type = 'type';
        suggestion = 'Verify type compatibility between operands';
      }

      errors.push({
        type,
        message,
        file: match[1],
        line: parseInt(match[2], 10),
        column: parseInt(match[3], 10),
        suggestion,
      });
    }

    const modMatch = combinedOutput.match(/go: (.+?): (.+?)(?:\n|$)/g);
    if (modMatch) {
      for (const match of modMatch) {
        const details = match.match(/go: (.+?): (.+?)(?:\n|$)/);
        if (details && details[1] && details[2]) {
          const detailMsg = details[2];
          if (!errors.some(e => e.message.includes(detailMsg))) {
            errors.push({
              type: 'dependency',
              message: `${details[1]}: ${details[2]}`,
              suggestion: "Run 'go mod tidy' or 'go mod download' to resolve dependencies",
            });
          }
        }
      }
    }

    const panicMatch = combinedOutput.match(/panic: (.+?)(?:\n|$)/);
    if (panicMatch && panicMatch[1]) {
      const stackMatch = combinedOutput.match(/goroutine \d+ \[.+\]:\n([\s\S]+?)(?=\n\n|$)/);
      const stackStr = stackMatch?.[1];
      const locationMatch = stackStr?.match(/\s+(.+\.go):(\d+)/);
      
      errors.push({
        type: 'runtime',
        message: `panic: ${panicMatch[1]}`,
        file: locationMatch?.[1],
        line: locationMatch?.[2] ? parseInt(locationMatch[2], 10) : undefined,
        stack: stackStr,
        suggestion: 'Check for nil pointer dereferences, index out of bounds, or other runtime issues',
      });
    }

    const buildMatch = combinedOutput.match(/build (.+?): (.+?)(?:\n|$)/);
    if (buildMatch && buildMatch[1] && buildMatch[2] && !errors.some(e => e.type === 'build')) {
      errors.push({
        type: 'build',
        message: `build ${buildMatch[1]}: ${buildMatch[2]}`,
      });
    }

    if (errors.length === 0 && stderr.trim()) {
      const firstLine = stderr.split('\n')[0];
      if (firstLine && !firstLine.startsWith('#')) {
        errors.push({
          type: 'unknown',
          message: firstLine,
          stack: stderr,
        });
      }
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

  getInstallCommand(_dependencies?: RuntimeDependency[]): string[] {
    return ['go', 'mod', 'download'];
  }

  getBuildCommand(entryPoint?: string): string[] {
    if (entryPoint) {
      return ['go', 'build', '-o', 'app', entryPoint];
    }
    return ['go', 'build', '-o', 'app', '.'];
  }

  getRunCommand(entryPoint: string, args: string[] = []): string[] {
    return ['go', 'run', entryPoint, ...args];
  }

  getEnvironmentVariables(): Record<string, string> {
    return {
      GO111MODULE: 'on',
      GOPROXY: 'https://proxy.golang.org,direct',
      GOSUMDB: 'sum.golang.org',
      CGO_ENABLED: '0',
      GOFLAGS: '-mod=readonly',
    };
  }

  getResourceRecommendation(fileCount: number, hasHeavyDependencies: boolean): RuntimeResourceRecommendation {
    const baseMemory = 128;
    const perFileMb = 5;
    const heavyDepsMultiplier = hasHeavyDependencies ? 2 : 1;

    const recommendedMemory = Math.min(
      (baseMemory + fileCount * perFileMb) * heavyDepsMultiplier,
      1024
    );

    return {
      minMemoryMb: 64,
      recommendedMemoryMb: recommendedMemory,
      maxMemoryMb: 1024,
      minCpuTimeMs: 10000,
      recommendedCpuTimeMs: hasHeavyDependencies ? 90000 : 60000,
      maxCpuTimeMs: 180000,
      recommendedProcesses: 8,
      notes: [
        'Go compilation can be memory-intensive',
        hasHeavyDependencies ? 'Heavy dependencies detected - initial compilation may take longer' : '',
        'CGO disabled for faster compilation in sandbox',
        'Go uses goroutines efficiently - process limit affects concurrency',
      ].filter(Boolean),
    };
  }

  parseDependencyFile(content: string): RuntimeDependency[] {
    const deps: RuntimeDependency[] = [];
    const lines = content.split('\n');
    
    let inRequire = false;
    for (const line of lines) {
      const trimmed = line.trim();
      
      if (trimmed === 'require (') {
        inRequire = true;
        continue;
      }
      
      if (trimmed === ')') {
        inRequire = false;
        continue;
      }

      if (inRequire || trimmed.startsWith('require ')) {
        const reqLine = trimmed.replace('require ', '');
        const match = reqLine.match(/^([^\s]+)\s+v?(.+)$/);
        if (match && match[1] && match[2]) {
          deps.push({
            name: match[1],
            version: match[2],
            dev: false,
          });
        }
      }
    }

    return deps;
  }

  generateDependencyFile(dependencies: RuntimeDependency[]): DependencyFile {
    const lines = [
      'module sandbox',
      '',
      'go 1.21',
      '',
    ];

    if (dependencies.length > 0) {
      lines.push('require (');
      for (const dep of dependencies) {
        const version = dep.version || 'latest';
        lines.push(`\t${dep.name} v${version.replace(/^v/, '')}`);
      }
      lines.push(')');
    }

    return {
      filename: 'go.mod',
      content: lines.join('\n') + '\n',
    };
  }

  detectEntryPoint(files: SandboxFile[]): string | null {
    const mainFiles = files.filter(f => {
      if (!f.path.endsWith('.go')) return false;
      return f.content.includes('package main') && f.content.includes('func main()');
    });

    if (mainFiles.length === 1 && mainFiles[0]) {
      return mainFiles[0].path;
    }

    const entryPoints = [
      'main.go',
      'cmd/main.go',
      'cmd/app/main.go',
      'app.go',
    ];

    for (const entry of entryPoints) {
      const file = files.find(f => f.path === entry);
      if (file && file.content.includes('package main')) {
        return entry;
      }
    }

    if (mainFiles.length > 0 && mainFiles[0]) {
      return mainFiles[0].path;
    }

    return null;
  }

  validateFiles(files: SandboxFile[]): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    const goFiles = files.filter(f => f.path.endsWith('.go'));

    if (goFiles.length === 0) {
      errors.push('No Go files found');
      return { valid: false, errors };
    }

    const hasMain = goFiles.some(f => 
      f.content.includes('package main') && f.content.includes('func main()')
    );

    if (!hasMain) {
      errors.push('No main package with main() function found');
    }

    const hasGoMod = files.some(f => f.path === 'go.mod');
    if (!hasGoMod) {
    }

    for (const file of goFiles) {
      if (!file.content.includes('package ')) {
        errors.push(`${file.path}: missing package declaration`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  getModuleInitCommand(moduleName: string = 'sandbox'): string[] {
    return ['go', 'mod', 'init', moduleName];
  }

  getTidyCommand(): string[] {
    return ['go', 'mod', 'tidy'];
  }

  getTestCommand(verbose: boolean = false): string[] {
    return verbose 
      ? ['go', 'test', '-v', './...']
      : ['go', 'test', './...'];
  }

  getFmtCommand(): string[] {
    return ['gofmt', '-w', '.'];
  }
}

export function createGoRuntime(): GoRuntime {
  return new GoRuntime();
}
