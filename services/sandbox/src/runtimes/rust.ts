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

export class RustRuntime implements Runtime {
  readonly language: RuntimeLanguage = 'rust';
  readonly supportedExtensions = ['.rs'];
  readonly configFiles = ['Cargo.toml', 'Cargo.lock', 'rust-toolchain', 'rust-toolchain.toml'];

  private readonly packageManager: PackageManager = 'cargo';

  async detectVersion(): Promise<RuntimeVersion | null> {
    try {
      const { stdout } = await execa('rustc', ['--version'], { timeout: 5000 });
      const match = stdout.match(/rustc (\d+)\.(\d+)\.(\d+)/);
      if (match && match[1] && match[2] && match[3]) {
        return {
          major: parseInt(match[1], 10),
          minor: parseInt(match[2], 10),
          patch: parseInt(match[3], 10),
          full: `${match[1]}.${match[2]}.${match[3]}`,
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  async getInfo(): Promise<RuntimeInfo> {
    const version = await this.detectVersion();
    let cargoVersion: RuntimeVersion | undefined;

    try {
      const { stdout } = await execa('cargo', ['--version'], { timeout: 5000 });
      const match = stdout.match(/cargo (\d+)\.(\d+)\.(\d+)/);
      if (match && match[1] && match[2] && match[3]) {
        cargoVersion = {
          major: parseInt(match[1], 10),
          minor: parseInt(match[2], 10),
          patch: parseInt(match[3], 10),
          full: `${match[1]}.${match[2]}.${match[3]}`,
        };
      }
    } catch {
    }

    return {
      language: this.language,
      version: version || { major: 0, minor: 0, patch: 0, full: 'unknown' },
      packageManager: this.packageManager,
      packageManagerVersion: cargoVersion,
      installedDependencies: [],
      availableCommands: ['rustc', 'cargo', 'rustfmt', 'clippy'],
      environmentVariables: this.getEnvironmentVariables(),
    };
  }

  parseErrors(stderr: string, stdout?: string): RuntimeError[] {
    const errors: RuntimeError[] = [];
    const combinedOutput = `${stdout || ''}\n${stderr}`;

    const errorBlocks = combinedOutput.split(/(?=error\[E\d+\]:|error:)/);
    
    for (const block of errorBlocks) {
      if (!block.trim().startsWith('error')) continue;

      const errorMatch = block.match(/error(?:\[E(\d+)\])?: (.+?)(?:\n|$)/);
      if (!errorMatch || !errorMatch[2]) continue;

      const errorCode = errorMatch[1];
      const message = errorMatch[2].trim();
      
      const locationMatch = block.match(/--> (.+?):(\d+):(\d+)/);
      const file = locationMatch?.[1];
      const line = locationMatch?.[2] ? parseInt(locationMatch[2], 10) : undefined;
      const column = locationMatch?.[3] ? parseInt(locationMatch[3], 10) : undefined;

      const helpMatch = block.match(/help: (.+?)(?:\n|$)/);
      const suggestion = helpMatch?.[1];

      let type: RuntimeError['type'] = 'compilation';

      if (message.includes('cannot find') || message.includes('unresolved import')) {
        type = 'import';
      } else if (message.includes('type') || message.includes('mismatched') || message.includes('expected')) {
        type = 'type';
      } else if (message.includes('borrow') || message.includes('lifetime') || message.includes('ownership')) {
        type = 'compilation';
      } else if (message.includes('syntax') || message.includes('expected')) {
        type = 'syntax';
      }

      errors.push({
        type,
        message: errorCode ? `E${errorCode}: ${message}` : message,
        file,
        line,
        column,
        suggestion,
      });
    }

    const panicMatch = combinedOutput.match(/thread '(.+?)' panicked at (.+?), (.+?):(\d+):(\d+)/);
    if (panicMatch && panicMatch[1] && panicMatch[2] && panicMatch[3] && panicMatch[4] && panicMatch[5]) {
      errors.push({
        type: 'runtime',
        message: `panic in thread '${panicMatch[1]}': ${panicMatch[2]}`,
        file: panicMatch[3],
        line: parseInt(panicMatch[4], 10),
        column: parseInt(panicMatch[5], 10),
        suggestion: 'Check for unwrap() calls on None/Err values or explicit panic!() calls',
      });
    }

    const cargoMatch = combinedOutput.match(/error: failed to (.+?)\n\nCaused by:\n\s+(.+?)(?:\n|$)/s);
    if (cargoMatch && cargoMatch[1] && cargoMatch[2]) {
      errors.push({
        type: 'dependency',
        message: `Failed to ${cargoMatch[1]}: ${cargoMatch[2]}`,
        suggestion: "Run 'cargo update' or check Cargo.toml for dependency issues",
      });
    }

    const warningMatches = combinedOutput.matchAll(/warning: (.+?)\n\s+--> (.+?):(\d+):(\d+)/g);
    for (const _match of warningMatches) {
    }

    if (errors.length === 0 && stderr.includes('error')) {
      const firstError = stderr.match(/error[:\[](.+?)(?:\n|$)/);
      if (firstError && firstError[1]) {
        errors.push({
          type: 'unknown',
          message: firstError[1].trim(),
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
      const stderrWithoutProgress = result.stderr
        .split('\n')
        .filter(line => !line.trim().startsWith('Compiling') && 
                       !line.trim().startsWith('Downloading') &&
                       !line.trim().startsWith('Finished') &&
                       !line.trim().startsWith('Running'))
        .join('\n');
      
      if (stderrWithoutProgress.trim()) {
        parts.push(`=== stderr ===\n${stderrWithoutProgress}`);
      }
    }

    parts.push(`=== exit code: ${result.exitCode ?? 'null'} ===`);
    parts.push(`=== duration: ${result.duration}ms ===`);

    return parts.join('\n\n');
  }

  getInstallCommand(_dependencies?: RuntimeDependency[]): string[] {
    return ['cargo', 'fetch'];
  }

  getBuildCommand(_entryPoint?: string): string[] {
    return ['cargo', 'build', '--release'];
  }

  getRunCommand(entryPoint: string, args: string[] = []): string[] {
    if (entryPoint === 'main.rs' || entryPoint === 'src/main.rs') {
      return ['cargo', 'run', '--release', '--', ...args];
    }
    
    return ['cargo', 'run', '--release', '--bin', entryPoint.replace(/\.rs$/, ''), '--', ...args];
  }

  getEnvironmentVariables(): Record<string, string> {
    return {
      CARGO_HOME: '/tmp/.cargo',
      RUSTUP_HOME: '/tmp/.rustup',
      CARGO_INCREMENTAL: '0',
      CARGO_NET_RETRY: '10',
      CARGO_HTTP_CHECK_REVOKE: 'false',
      RUST_BACKTRACE: '1',
    };
  }

  getResourceRecommendation(fileCount: number, hasHeavyDependencies: boolean): RuntimeResourceRecommendation {
    const baseMemory = 256;
    const perFileMb = 10;
    const heavyDepsMultiplier = hasHeavyDependencies ? 2.5 : 1;

    const recommendedMemory = Math.min(
      (baseMemory + fileCount * perFileMb) * heavyDepsMultiplier,
      2048
    );

    return {
      minMemoryMb: 128,
      recommendedMemoryMb: recommendedMemory,
      maxMemoryMb: 2048,
      minCpuTimeMs: 30000,
      recommendedCpuTimeMs: hasHeavyDependencies ? 180000 : 120000,
      maxCpuTimeMs: 300000,
      recommendedProcesses: 4,
      notes: [
        'Rust compilation is memory and CPU intensive',
        'First compilation downloads and compiles all dependencies',
        hasHeavyDependencies ? 'Heavy dependencies detected - expect longer compilation times' : '',
        'Release builds are optimized but take longer to compile',
        'Consider using cargo check for faster iteration',
      ].filter(Boolean),
    };
  }

  parseDependencyFile(content: string): RuntimeDependency[] {
    const deps: RuntimeDependency[] = [];
    const lines = content.split('\n');
    
    let inDeps = false;
    let inDevDeps = false;
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      if (trimmed === '[dependencies]') {
        inDeps = true;
        inDevDeps = false;
        continue;
      }
      
      if (trimmed === '[dev-dependencies]') {
        inDeps = false;
        inDevDeps = true;
        continue;
      }
      
      if (trimmed.startsWith('[')) {
        inDeps = false;
        inDevDeps = false;
        continue;
      }

      if (inDeps || inDevDeps) {
        const simpleMatch = trimmed.match(/^([a-zA-Z0-9_-]+)\s*=\s*"([^"]+)"/);
        if (simpleMatch && simpleMatch[1] && simpleMatch[2]) {
          deps.push({
            name: simpleMatch[1],
            version: simpleMatch[2],
            dev: inDevDeps,
          });
          continue;
        }

        const tableMatch = trimmed.match(/^([a-zA-Z0-9_-]+)\s*=\s*\{.*version\s*=\s*"([^"]+)"/);
        if (tableMatch && tableMatch[1] && tableMatch[2]) {
          deps.push({
            name: tableMatch[1],
            version: tableMatch[2],
            dev: inDevDeps,
          });
        }
      }
    }

    return deps;
  }

  generateDependencyFile(dependencies: RuntimeDependency[]): DependencyFile {
    const lines = [
      '[package]',
      'name = "sandbox"',
      'version = "0.1.0"',
      'edition = "2021"',
      '',
    ];

    const prodDeps = dependencies.filter(d => !d.dev);
    const devDeps = dependencies.filter(d => d.dev);

    if (prodDeps.length > 0) {
      lines.push('[dependencies]');
      for (const dep of prodDeps) {
        const version = dep.version || '*';
        lines.push(`${dep.name} = "${version}"`);
      }
      lines.push('');
    }

    if (devDeps.length > 0) {
      lines.push('[dev-dependencies]');
      for (const dep of devDeps) {
        const version = dep.version || '*';
        lines.push(`${dep.name} = "${version}"`);
      }
      lines.push('');
    }

    return {
      filename: 'Cargo.toml',
      content: lines.join('\n'),
    };
  }

  detectEntryPoint(files: SandboxFile[]): string | null {
    if (files.some(f => f.path === 'src/main.rs')) {
      return 'src/main.rs';
    }

    if (files.some(f => f.path === 'main.rs')) {
      return 'main.rs';
    }

    const hasCargoToml = files.find(f => f.path === 'Cargo.toml');
    if (hasCargoToml) {
      const binMatch = hasCargoToml.content.match(/\[\[bin\]\]\s+name\s*=\s*"([^"]+)"\s+path\s*=\s*"([^"]+)"/);
      if (binMatch && binMatch[2]) {
        return binMatch[2];
      }
    }

    const mainFile = files.find(f => 
      f.path.endsWith('.rs') && f.content.includes('fn main()')
    );
    return mainFile?.path || null;
  }

  validateFiles(files: SandboxFile[]): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    const rsFiles = files.filter(f => f.path.endsWith('.rs'));

    if (rsFiles.length === 0) {
      errors.push('No Rust files found');
      return { valid: false, errors };
    }

    const hasMain = rsFiles.some(f => f.content.includes('fn main()'));
    if (!hasMain) {
      errors.push('No main() function found');
    }

    const hasCargoToml = files.some(f => f.path === 'Cargo.toml');
    if (!hasCargoToml) {
    }

    for (const file of rsFiles) {
      const bracketMatch = file.content.match(/\{/g)?.length || 0;
      const closeBracketMatch = file.content.match(/\}/g)?.length || 0;
      if (bracketMatch !== closeBracketMatch) {
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  getCheckCommand(): string[] {
    return ['cargo', 'check'];
  }

  getClippyCommand(): string[] {
    return ['cargo', 'clippy', '--', '-D', 'warnings'];
  }

  getFmtCommand(): string[] {
    return ['cargo', 'fmt'];
  }

  getTestCommand(): string[] {
    return ['cargo', 'test'];
  }

  getDocCommand(): string[] {
    return ['cargo', 'doc', '--no-deps'];
  }
}

export function createRustRuntime(): RustRuntime {
  return new RustRuntime();
}
