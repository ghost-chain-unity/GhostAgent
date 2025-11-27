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

export class PythonRuntime implements Runtime {
  readonly language: RuntimeLanguage = 'python';
  readonly supportedExtensions = ['.py', '.pyw', '.pyi'];
  readonly configFiles = ['requirements.txt', 'setup.py', 'setup.cfg', 'pyproject.toml', 'Pipfile', 'poetry.lock'];

  private packageManager: PackageManager = 'pip';
  private pythonCommand: string = 'python3';

  constructor(packageManager: PackageManager = 'pip') {
    if (['pip', 'pipenv', 'poetry'].includes(packageManager)) {
      this.packageManager = packageManager;
    }
  }

  async detectVersion(): Promise<RuntimeVersion | null> {
    const commands = ['python3', 'python'];
    
    for (const cmd of commands) {
      try {
        const { stdout } = await execa(cmd, ['--version'], { timeout: 5000 });
        const match = stdout.trim().match(/Python (\d+)\.(\d+)\.(\d+)/);
        if (match && match[1] && match[2] && match[3]) {
          this.pythonCommand = cmd;
          return {
            major: parseInt(match[1], 10),
            minor: parseInt(match[2], 10),
            patch: parseInt(match[3], 10),
            full: `${match[1]}.${match[2]}.${match[3]}`,
          };
        }
      } catch {
        continue;
      }
    }
    return null;
  }

  async getInfo(): Promise<RuntimeInfo> {
    const version = await this.detectVersion();
    let pmVersion: RuntimeVersion | undefined;

    try {
      const { stdout } = await execa(this.pythonCommand, ['-m', 'pip', '--version'], { timeout: 5000 });
      const match = stdout.match(/pip (\d+)\.(\d+)(?:\.(\d+))?/);
      if (match && match[1] && match[2]) {
        pmVersion = {
          major: parseInt(match[1], 10),
          minor: parseInt(match[2], 10),
          patch: parseInt(match[3] || '0', 10),
          full: `${match[1]}.${match[2]}${match[3] ? '.' + match[3] : ''}`,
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
      availableCommands: [this.pythonCommand, 'pip', 'pip3', 'pipenv', 'poetry'],
      environmentVariables: this.getEnvironmentVariables(),
    };
  }

  parseErrors(stderr: string, stdout?: string): RuntimeError[] {
    const errors: RuntimeError[] = [];
    const combinedOutput = `${stdout || ''}\n${stderr}`;

    const syntaxMatch = combinedOutput.match(/File "(.+?)", line (\d+)\n\s+(.+)\n\s+\^\n(SyntaxError|IndentationError): (.+)/);
    if (syntaxMatch && syntaxMatch[1] && syntaxMatch[2] && syntaxMatch[4] && syntaxMatch[5]) {
      errors.push({
        type: 'syntax',
        message: `${syntaxMatch[4]}: ${syntaxMatch[5]}`,
        file: syntaxMatch[1],
        line: parseInt(syntaxMatch[2], 10),
        suggestion: syntaxMatch[4] === 'IndentationError' 
          ? 'Check your indentation - Python requires consistent spacing'
          : 'Check for syntax errors like missing colons, brackets, or invalid characters',
      });
    }

    const nameMatch = combinedOutput.match(/NameError: name '(.+?)' is not defined/);
    if (nameMatch) {
      errors.push({
        type: 'runtime',
        message: `NameError: name '${nameMatch[1]}' is not defined`,
        suggestion: `Make sure '${nameMatch[1]}' is defined before use or check for typos`,
      });
    }

    const typeMatch = combinedOutput.match(/TypeError: (.+?)(?:\n|$)/);
    if (typeMatch) {
      errors.push({
        type: 'type',
        message: `TypeError: ${typeMatch[1]}`,
        suggestion: 'Verify the types of arguments and operands',
      });
    }

    const importMatch = combinedOutput.match(/(?:ModuleNotFoundError|ImportError): No module named '(.+?)'/);
    if (importMatch) {
      errors.push({
        type: 'import',
        message: `No module named '${importMatch[1]}'`,
        suggestion: `Run 'pip install ${importMatch[1]}' to install the missing package`,
      });
    }

    const attrMatch = combinedOutput.match(/AttributeError: (.+?)(?:\n|$)/);
    if (attrMatch) {
      errors.push({
        type: 'runtime',
        message: `AttributeError: ${attrMatch[1]}`,
        suggestion: 'Verify the attribute exists on the object',
      });
    }

    const keyMatch = combinedOutput.match(/KeyError: (.+?)(?:\n|$)/);
    if (keyMatch) {
      errors.push({
        type: 'runtime',
        message: `KeyError: ${keyMatch[1]}`,
        suggestion: 'Use .get() method or check if key exists before accessing',
      });
    }

    const indexMatch = combinedOutput.match(/IndexError: (.+?)(?:\n|$)/);
    if (indexMatch) {
      errors.push({
        type: 'runtime',
        message: `IndexError: ${indexMatch[1]}`,
        suggestion: 'Check array bounds before accessing elements',
      });
    }

    const valueMatch = combinedOutput.match(/ValueError: (.+?)(?:\n|$)/);
    if (valueMatch) {
      errors.push({
        type: 'runtime',
        message: `ValueError: ${valueMatch[1]}`,
        suggestion: 'Validate input values before processing',
      });
    }

    const tracebackMatch = combinedOutput.match(/Traceback \(most recent call last\):([\s\S]+?)(?=\n\S|$)/);
    if (tracebackMatch && tracebackMatch[1] && errors.length === 0) {
      const traceback = tracebackMatch[1];
      const lastError = traceback.match(/(\w+Error): (.+?)$/m);
      if (lastError && lastError[1] && lastError[2]) {
        const locationMatch = traceback.match(/File "(.+?)", line (\d+)/g);
        const lastLocationStr = locationMatch?.[locationMatch.length - 1];
        const lastLocation = lastLocationStr?.match(/File "(.+?)", line (\d+)/);
        
        errors.push({
          type: 'runtime',
          message: `${lastError[1]}: ${lastError[2]}`,
          file: lastLocation?.[1],
          line: lastLocation?.[2] ? parseInt(lastLocation[2], 10) : undefined,
          stack: traceback,
        });
      }
    }

    if (errors.length === 0 && stderr.trim()) {
      errors.push({
        type: 'unknown',
        message: stderr.split('\n')[0] || 'Unknown error',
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
    switch (this.packageManager) {
      case 'poetry':
        if (dependencies && dependencies.length > 0) {
          return ['poetry', 'add', ...dependencies.map(d => d.version ? `${d.name}@${d.version}` : d.name)];
        }
        return ['poetry', 'install', '--no-interaction'];

      case 'pipenv':
        if (dependencies && dependencies.length > 0) {
          return ['pipenv', 'install', ...dependencies.map(d => d.version ? `${d.name}==${d.version}` : d.name)];
        }
        return ['pipenv', 'install'];

      default:
        if (dependencies && dependencies.length > 0) {
          return [this.pythonCommand, '-m', 'pip', 'install', '--quiet', '--no-cache-dir',
            ...dependencies.map(d => d.version ? `${d.name}==${d.version}` : d.name)];
        }
        return [this.pythonCommand, '-m', 'pip', 'install', '--quiet', '--no-cache-dir', '-r', 'requirements.txt'];
    }
  }

  getBuildCommand(_entryPoint?: string): string[] {
    return [this.pythonCommand, '-m', 'py_compile'];
  }

  getRunCommand(entryPoint: string, args: string[] = []): string[] {
    return [this.pythonCommand, entryPoint, ...args];
  }

  getEnvironmentVariables(): Record<string, string> {
    return {
      PYTHONDONTWRITEBYTECODE: '1',
      PYTHONUNBUFFERED: '1',
      PYTHONHASHSEED: 'random',
      PIP_NO_CACHE_DIR: '1',
      PIP_DISABLE_PIP_VERSION_CHECK: '1',
    };
  }

  getResourceRecommendation(fileCount: number, hasHeavyDependencies: boolean): RuntimeResourceRecommendation {
    const baseMemory = 64;
    const perFileMb = 1;
    const heavyDepsMultiplier = hasHeavyDependencies ? 3 : 1;

    const recommendedMemory = Math.min(
      (baseMemory + fileCount * perFileMb) * heavyDepsMultiplier,
      512
    );

    return {
      minMemoryMb: 32,
      recommendedMemoryMb: recommendedMemory,
      maxMemoryMb: 512,
      minCpuTimeMs: 5000,
      recommendedCpuTimeMs: hasHeavyDependencies ? 60000 : 30000,
      maxCpuTimeMs: 120000,
      recommendedProcesses: 5,
      notes: [
        'Python uses reference counting for memory management',
        hasHeavyDependencies ? 'Heavy dependencies (numpy, pandas, etc.) detected - increased memory allocation' : '',
        'Consider using virtual environments for dependency isolation',
      ].filter(Boolean),
    };
  }

  parseDependencyFile(content: string): RuntimeDependency[] {
    const deps: RuntimeDependency[] = [];
    const lines = content.split('\n');

    for (const line of lines) {
      const trimmed = line.trim();
      
      if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('-')) {
        continue;
      }

      const match = trimmed.match(/^([a-zA-Z0-9_-]+)(?:\[.+\])?(?:(==|>=|<=|~=|!=|>|<)(.+))?$/);
      if (match && match[1]) {
        deps.push({
          name: match[1],
          version: match[3] || undefined,
          dev: false,
        });
      }
    }

    return deps;
  }

  generateDependencyFile(dependencies: RuntimeDependency[]): DependencyFile {
    const lines = dependencies.map(dep => {
      if (dep.version) {
        return `${dep.name}==${dep.version}`;
      }
      return dep.name;
    });

    return {
      filename: 'requirements.txt',
      content: lines.join('\n') + '\n',
    };
  }

  detectEntryPoint(files: SandboxFile[]): string | null {
    const hasPyproject = files.find(f => f.path === 'pyproject.toml');
    if (hasPyproject) {
      const scriptMatch = hasPyproject.content.match(/\[tool\.poetry\.scripts\]\s+[\w-]+\s*=\s*"([^"]+)"/);
      if (scriptMatch && scriptMatch[1]) {
        const modulePath = scriptMatch[1].split(':')[0];
        if (modulePath) {
          return modulePath.replace(/\./g, '/') + '.py';
        }
      }
    }

    const entryPoints = [
      'main.py',
      'app.py',
      '__main__.py',
      'run.py',
      'src/main.py',
      'src/app.py',
      'src/__main__.py',
    ];

    for (const entry of entryPoints) {
      if (files.some(f => f.path === entry)) {
        return entry;
      }
    }

    const pyFile = files.find(f => 
      this.supportedExtensions.some(ext => f.path.endsWith(ext)) &&
      !f.path.startsWith('test') &&
      !f.path.includes('/test') &&
      !f.path.endsWith('_test.py')
    );
    return pyFile?.path || null;
  }

  validateFiles(files: SandboxFile[]): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    const pyFiles = files.filter(f =>
      this.supportedExtensions.some(ext => f.path.endsWith(ext))
    );

    if (pyFiles.length === 0) {
      errors.push('No Python files found');
    }

    const hasRequirements = files.some(f => 
      f.path === 'requirements.txt' || 
      f.path === 'pyproject.toml' ||
      f.path === 'Pipfile'
    );

    for (const file of pyFiles) {
      if (file.content.includes('\t')) {
        const tabLine = file.content.split('\n').findIndex(line => line.includes('\t')) + 1;
        if (tabLine > 0) {
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

export function createPythonRuntime(packageManager?: PackageManager): PythonRuntime {
  return new PythonRuntime(packageManager);
}
