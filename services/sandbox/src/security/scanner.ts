import type { SandboxFile, SupportedLanguage } from '../types/index.js';

export type ScanSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface ScanFinding {
  id: string;
  severity: ScanSeverity;
  category: string;
  message: string;
  file?: string;
  line?: number;
  column?: number;
  pattern?: string;
  context?: string;
}

export interface ScanResult {
  passed: boolean;
  findings: ScanFinding[];
  scannedFiles: number;
  scanDurationMs: number;
  blockedPatterns: string[];
}

export interface SecurityPattern {
  id: string;
  pattern: RegExp;
  severity: ScanSeverity;
  category: string;
  message: string;
  languages?: SupportedLanguage[];
}

const DANGEROUS_EVAL_PATTERNS: SecurityPattern[] = [
  {
    id: 'EVAL_CALL',
    pattern: /\beval\s*\(/g,
    severity: 'critical',
    category: 'code_injection',
    message: 'Direct eval() call detected - potential code injection vulnerability',
    languages: ['javascript', 'typescript', 'python'],
  },
  {
    id: 'FUNCTION_CONSTRUCTOR',
    pattern: /new\s+Function\s*\(/g,
    severity: 'critical',
    category: 'code_injection',
    message: 'Function constructor detected - potential code injection vulnerability',
    languages: ['javascript', 'typescript'],
  },
  {
    id: 'EXEC_CALL',
    pattern: /\bexec\s*\(/g,
    severity: 'high',
    category: 'code_execution',
    message: 'exec() call detected - potential arbitrary code execution',
    languages: ['python'],
  },
  {
    id: 'COMPILE_CALL',
    pattern: /\bcompile\s*\([^)]*,\s*[^)]*,\s*['"]exec['"]\s*\)/g,
    severity: 'high',
    category: 'code_execution',
    message: 'compile() with exec mode detected',
    languages: ['python'],
  },
  {
    id: 'VM_RUNIN',
    pattern: /vm\.(runInContext|runInNewContext|runInThisContext|compileFunction)\s*\(/g,
    severity: 'critical',
    category: 'code_injection',
    message: 'Node.js vm module execution detected',
    languages: ['javascript', 'typescript'],
  },
];

const SHELL_INJECTION_PATTERNS: SecurityPattern[] = [
  {
    id: 'CHILD_PROCESS_EXEC',
    pattern: /child_process\s*\.\s*(exec|execSync|spawn|spawnSync|fork)\s*\(/g,
    severity: 'critical',
    category: 'shell_injection',
    message: 'Child process execution detected - potential command injection',
    languages: ['javascript', 'typescript'],
  },
  {
    id: 'SUBPROCESS_SHELL',
    pattern: /subprocess\.(run|Popen|call|check_output)\s*\([^)]*shell\s*=\s*True/g,
    severity: 'critical',
    category: 'shell_injection',
    message: 'Subprocess with shell=True detected - potential command injection',
    languages: ['python'],
  },
  {
    id: 'OS_SYSTEM',
    pattern: /os\.(system|popen|popen2|popen3|popen4)\s*\(/g,
    severity: 'critical',
    category: 'shell_injection',
    message: 'os.system() or os.popen() detected - potential command injection',
    languages: ['python'],
  },
  {
    id: 'BACKTICK_EXEC',
    pattern: /`[^`]*\$\{[^}]+\}[^`]*`/g,
    severity: 'high',
    category: 'shell_injection',
    message: 'Template literal with interpolation in shell context detected',
    languages: ['javascript', 'typescript', 'bash', 'shell'],
  },
  {
    id: 'BASH_EVAL',
    pattern: /\$\([^)]+\)|\$\{[^}]+\}/g,
    severity: 'medium',
    category: 'shell_injection',
    message: 'Shell command substitution detected',
    languages: ['bash', 'shell'],
  },
];

const FILESYSTEM_PATTERNS: SecurityPattern[] = [
  {
    id: 'FS_WRITE_SYNC',
    pattern: /fs\.(writeFileSync|appendFileSync|writeFile|appendFile)\s*\(/g,
    severity: 'medium',
    category: 'filesystem',
    message: 'File write operation detected',
    languages: ['javascript', 'typescript'],
  },
  {
    id: 'FS_UNLINK',
    pattern: /fs\.(unlink|unlinkSync|rmdir|rmdirSync|rm|rmSync)\s*\(/g,
    severity: 'high',
    category: 'filesystem',
    message: 'File deletion operation detected',
    languages: ['javascript', 'typescript'],
  },
  {
    id: 'FS_CHMOD',
    pattern: /fs\.(chmod|chmodSync|chown|chownSync)\s*\(/g,
    severity: 'high',
    category: 'filesystem',
    message: 'File permission modification detected',
    languages: ['javascript', 'typescript'],
  },
  {
    id: 'PYTHON_FILE_WRITE',
    pattern: /open\s*\([^)]*,\s*['"][wax]/g,
    severity: 'medium',
    category: 'filesystem',
    message: 'File write operation detected in Python',
    languages: ['python'],
  },
  {
    id: 'SHUTIL_OPERATIONS',
    pattern: /shutil\.(rmtree|move|copy|copy2)\s*\(/g,
    severity: 'medium',
    category: 'filesystem',
    message: 'Shutil file operations detected',
    languages: ['python'],
  },
  {
    id: 'OS_REMOVE',
    pattern: /os\.(remove|unlink|rmdir|removedirs)\s*\(/g,
    severity: 'high',
    category: 'filesystem',
    message: 'OS file removal operation detected',
    languages: ['python'],
  },
];

const NETWORK_PATTERNS: SecurityPattern[] = [
  {
    id: 'HTTP_REQUEST',
    pattern: /(fetch|axios|request|http\.get|https\.get|urllib|requests\.get|requests\.post)\s*\(/g,
    severity: 'medium',
    category: 'network',
    message: 'HTTP request detected',
  },
  {
    id: 'SOCKET_CREATE',
    pattern: /(net\.Socket|dgram\.createSocket|socket\.socket|WebSocket)\s*\(/g,
    severity: 'high',
    category: 'network',
    message: 'Raw socket creation detected',
  },
  {
    id: 'DNS_LOOKUP',
    pattern: /dns\.(lookup|resolve|resolve4|resolve6)\s*\(/g,
    severity: 'low',
    category: 'network',
    message: 'DNS lookup detected',
    languages: ['javascript', 'typescript'],
  },
];

const CRYPTO_MINING_PATTERNS: SecurityPattern[] = [
  {
    id: 'CRYPTO_MINER_URL',
    pattern: /(coinhive|cryptoloot|minero\.cc|coin-hive|coinimp|crypto-loot|webminerpool)/gi,
    severity: 'critical',
    category: 'crypto_mining',
    message: 'Known cryptocurrency mining service detected',
  },
  {
    id: 'CRYPTO_MINING_KEYWORDS',
    pattern: /\b(cryptonight|stratum\+tcp|xmrig|minergate|nanopool|hashrate)\b/gi,
    severity: 'critical',
    category: 'crypto_mining',
    message: 'Cryptocurrency mining keywords detected',
  },
  {
    id: 'WASM_CRYPTO',
    pattern: /WebAssembly\.(instantiate|compile)[^;]*\.(crypto|hash|mine)/gi,
    severity: 'high',
    category: 'crypto_mining',
    message: 'WebAssembly with crypto operations detected',
  },
  {
    id: 'WORKER_MINING',
    pattern: /new\s+Worker\s*\([^)]*miner/gi,
    severity: 'critical',
    category: 'crypto_mining',
    message: 'Worker thread potentially used for mining',
  },
];

const DATA_EXFILTRATION_PATTERNS: SecurityPattern[] = [
  {
    id: 'BASE64_URL',
    pattern: /https?:\/\/[A-Za-z0-9+/=]{50,}/g,
    severity: 'high',
    category: 'data_exfiltration',
    message: 'Potential base64 encoded URL detected',
  },
  {
    id: 'HEX_ENCODED_DATA',
    pattern: /\\x[0-9a-fA-F]{2}(\\x[0-9a-fA-F]{2}){10,}/g,
    severity: 'high',
    category: 'data_exfiltration',
    message: 'Hex encoded data sequence detected',
  },
  {
    id: 'ENV_EXFIL',
    pattern: /(process\.env|os\.environ|getenv)\s*\[[^\]]+\]\s*\+\s*(fetch|request|http)/g,
    severity: 'critical',
    category: 'data_exfiltration',
    message: 'Environment variable exfiltration pattern detected',
  },
  {
    id: 'DISCORD_WEBHOOK',
    pattern: /discord(app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+/gi,
    severity: 'critical',
    category: 'data_exfiltration',
    message: 'Discord webhook URL detected - potential data exfiltration',
  },
  {
    id: 'TELEGRAM_BOT',
    pattern: /api\.telegram\.org\/bot[0-9]+:[A-Za-z0-9_-]+/gi,
    severity: 'critical',
    category: 'data_exfiltration',
    message: 'Telegram bot API URL detected - potential data exfiltration',
  },
];

const DEPENDENCY_PATTERNS: SecurityPattern[] = [
  {
    id: 'REQUIRE_HTTP',
    pattern: /require\s*\(\s*['"]https?:/g,
    severity: 'critical',
    category: 'dependency',
    message: 'Remote code execution via HTTP require',
    languages: ['javascript', 'typescript'],
  },
  {
    id: 'IMPORT_HTTP',
    pattern: /import\s+.*from\s+['"]https?:/g,
    severity: 'critical',
    category: 'dependency',
    message: 'Remote code execution via HTTP import',
    languages: ['javascript', 'typescript'],
  },
  {
    id: 'PIP_INSTALL_URL',
    pattern: /pip\s+install\s+.*https?:/g,
    severity: 'high',
    category: 'dependency',
    message: 'pip install from URL detected',
    languages: ['python', 'bash', 'shell'],
  },
  {
    id: 'NPM_INSTALL_URL',
    pattern: /npm\s+(install|i)\s+https?:/g,
    severity: 'high',
    category: 'dependency',
    message: 'npm install from URL detected',
    languages: ['javascript', 'typescript', 'bash', 'shell'],
  },
];

const PRIVILEGE_ESCALATION_PATTERNS: SecurityPattern[] = [
  {
    id: 'SUDO_USAGE',
    pattern: /\bsudo\s+/g,
    severity: 'critical',
    category: 'privilege_escalation',
    message: 'sudo command usage detected',
    languages: ['bash', 'shell'],
  },
  {
    id: 'SETUID',
    pattern: /os\.set(uid|gid|euid|egid)\s*\(/g,
    severity: 'critical',
    category: 'privilege_escalation',
    message: 'UID/GID modification attempt detected',
    languages: ['python'],
  },
  {
    id: 'CHMOD_SETUID',
    pattern: /chmod\s+[0-7]*[4567][0-7]{3}/g,
    severity: 'critical',
    category: 'privilege_escalation',
    message: 'Setuid/setgid permission modification detected',
    languages: ['bash', 'shell'],
  },
  {
    id: 'CAPABILITIES',
    pattern: /setcap|getcap|capsh/g,
    severity: 'high',
    category: 'privilege_escalation',
    message: 'Linux capabilities manipulation detected',
    languages: ['bash', 'shell'],
  },
];

const ALL_PATTERNS: SecurityPattern[] = [
  ...DANGEROUS_EVAL_PATTERNS,
  ...SHELL_INJECTION_PATTERNS,
  ...FILESYSTEM_PATTERNS,
  ...NETWORK_PATTERNS,
  ...CRYPTO_MINING_PATTERNS,
  ...DATA_EXFILTRATION_PATTERNS,
  ...DEPENDENCY_PATTERNS,
  ...PRIVILEGE_ESCALATION_PATTERNS,
];

export interface ScannerOptions {
  checkEval?: boolean;
  checkShellInjection?: boolean;
  checkFilesystem?: boolean;
  checkNetwork?: boolean;
  checkCryptoMining?: boolean;
  checkDataExfiltration?: boolean;
  checkDependencies?: boolean;
  checkPrivilegeEscalation?: boolean;
  blockOnCritical?: boolean;
  blockOnHigh?: boolean;
  customPatterns?: SecurityPattern[];
}

const DEFAULT_OPTIONS: ScannerOptions = {
  checkEval: true,
  checkShellInjection: true,
  checkFilesystem: true,
  checkNetwork: true,
  checkCryptoMining: true,
  checkDataExfiltration: true,
  checkDependencies: true,
  checkPrivilegeEscalation: true,
  blockOnCritical: true,
  blockOnHigh: true,
};

export class SecurityScanner {
  private options: ScannerOptions;
  private patterns: SecurityPattern[];

  constructor(options: Partial<ScannerOptions> = {}) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
    this.patterns = this.buildPatternList();
  }

  private buildPatternList(): SecurityPattern[] {
    const patterns: SecurityPattern[] = [];

    if (this.options.checkEval) {
      patterns.push(...DANGEROUS_EVAL_PATTERNS);
    }
    if (this.options.checkShellInjection) {
      patterns.push(...SHELL_INJECTION_PATTERNS);
    }
    if (this.options.checkFilesystem) {
      patterns.push(...FILESYSTEM_PATTERNS);
    }
    if (this.options.checkNetwork) {
      patterns.push(...NETWORK_PATTERNS);
    }
    if (this.options.checkCryptoMining) {
      patterns.push(...CRYPTO_MINING_PATTERNS);
    }
    if (this.options.checkDataExfiltration) {
      patterns.push(...DATA_EXFILTRATION_PATTERNS);
    }
    if (this.options.checkDependencies) {
      patterns.push(...DEPENDENCY_PATTERNS);
    }
    if (this.options.checkPrivilegeEscalation) {
      patterns.push(...PRIVILEGE_ESCALATION_PATTERNS);
    }
    if (this.options.customPatterns) {
      patterns.push(...this.options.customPatterns);
    }

    return patterns;
  }

  scan(files: SandboxFile[], language?: SupportedLanguage): ScanResult {
    const startTime = Date.now();
    const findings: ScanFinding[] = [];
    const blockedPatterns: string[] = [];

    for (const file of files) {
      const fileFindings = this.scanFile(file, language);
      findings.push(...fileFindings);
    }

    for (const finding of findings) {
      if (
        (this.options.blockOnCritical && finding.severity === 'critical') ||
        (this.options.blockOnHigh && finding.severity === 'high')
      ) {
        if (!blockedPatterns.includes(finding.id)) {
          blockedPatterns.push(finding.id);
        }
      }
    }

    return {
      passed: blockedPatterns.length === 0,
      findings,
      scannedFiles: files.length,
      scanDurationMs: Date.now() - startTime,
      blockedPatterns,
    };
  }

  scanFile(file: SandboxFile, language?: SupportedLanguage): ScanFinding[] {
    const findings: ScanFinding[] = [];
    const content = file.content;
    const lines = content.split('\n');

    for (const pattern of this.patterns) {
      if (pattern.languages && language && !pattern.languages.includes(language)) {
        continue;
      }

      const regex = new RegExp(pattern.pattern.source, pattern.pattern.flags);
      let match: RegExpExecArray | null;

      while ((match = regex.exec(content)) !== null) {
        const position = this.getLineAndColumn(content, match.index);
        const contextLine = lines[position.line - 1] || '';

        findings.push({
          id: pattern.id,
          severity: pattern.severity,
          category: pattern.category,
          message: pattern.message,
          file: file.path,
          line: position.line,
          column: position.column,
          pattern: match[0],
          context: contextLine.trim().slice(0, 100),
        });
      }
    }

    return findings;
  }

  scanCommand(command: string[]): ScanFinding[] {
    const findings: ScanFinding[] = [];
    const commandStr = command.join(' ');

    const dangerousCommands = [
      { pattern: /\brm\s+-rf?\s+\//, message: 'Dangerous recursive delete from root' },
      { pattern: /\bdd\s+if=.*of=\/dev\//, message: 'Direct device write detected' },
      { pattern: /\b(curl|wget)\s+.*\|\s*(bash|sh)/, message: 'Remote script execution' },
      { pattern: /\bmkfifo\b/, message: 'Named pipe creation (potential reverse shell)' },
      { pattern: /\/dev\/tcp\//, message: 'Bash TCP device (potential reverse shell)' },
      { pattern: /\bnc\s+-[elp]/, message: 'Netcat listener (potential backdoor)' },
      { pattern: /\bsocat\b/, message: 'Socat utility (potential reverse shell)' },
      { pattern: /\bcrontab\s+-[re]/, message: 'Crontab modification attempt' },
      { pattern: /\bkillall\b|\bpkill\b/, message: 'Process kill command detected' },
      { pattern: /\breboot\b|\bshutdown\b|\binit\s+0/, message: 'System shutdown/reboot command' },
    ];

    for (const check of dangerousCommands) {
      if (check.pattern.test(commandStr)) {
        findings.push({
          id: 'DANGEROUS_COMMAND',
          severity: 'critical',
          category: 'shell_injection',
          message: check.message,
          context: commandStr.slice(0, 100),
        });
      }
    }

    return findings;
  }

  private getLineAndColumn(content: string, index: number): { line: number; column: number } {
    const beforeMatch = content.slice(0, index);
    const lines = beforeMatch.split('\n');
    const line = lines.length;
    const lastLine = lines[lines.length - 1] ?? '';
    const column = lastLine.length + 1;
    return { line, column };
  }

  getPatternCount(): number {
    return this.patterns.length;
  }

  addPattern(pattern: SecurityPattern): void {
    this.patterns.push(pattern);
  }

  removePattern(patternId: string): boolean {
    const index = this.patterns.findIndex((p) => p.id === patternId);
    if (index !== -1) {
      this.patterns.splice(index, 1);
      return true;
    }
    return false;
  }
}

export function createScanner(options?: Partial<ScannerOptions>): SecurityScanner {
  return new SecurityScanner(options);
}

export function quickScan(files: SandboxFile[], language?: SupportedLanguage): ScanResult {
  const scanner = new SecurityScanner();
  return scanner.scan(files, language);
}

export {
  ALL_PATTERNS,
  DANGEROUS_EVAL_PATTERNS,
  SHELL_INJECTION_PATTERNS,
  FILESYSTEM_PATTERNS,
  NETWORK_PATTERNS,
  CRYPTO_MINING_PATTERNS,
  DATA_EXFILTRATION_PATTERNS,
  DEPENDENCY_PATTERNS,
  PRIVILEGE_ESCALATION_PATTERNS,
};
