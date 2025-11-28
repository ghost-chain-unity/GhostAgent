/**
 * Security Scanner for Code Execution
 * Phase 2.6 - Sandbox Security
 */

import crypto from 'crypto';
import type { 
  SupportedLanguage, 
  SecurityScanResult, 
  SecurityIssue 
} from './types.js';
import { DANGEROUS_PATTERNS } from './config.js';

export class SecurityScanner {
  private readonly dangerousPatterns: Record<SupportedLanguage, RegExp[]>;

  constructor() {
    this.dangerousPatterns = { ...DANGEROUS_PATTERNS };
  }

  scan(code: string, language: SupportedLanguage): SecurityScanResult {
    const issues: SecurityIssue[] = [];
    const lines = code.split('\n');
    const patterns = this.dangerousPatterns[language] || [];

    for (let lineNum = 0; lineNum < lines.length; lineNum++) {
      const line = lines[lineNum];
      
      for (const pattern of patterns) {
        pattern.lastIndex = 0;
        let match;
        while ((match = pattern.exec(line)) !== null) {
          issues.push({
            severity: this.getSeverity(pattern.source),
            type: 'dangerous_pattern',
            message: `Potentially dangerous pattern detected: ${match[0]}`,
            line: lineNum + 1,
            column: match.index + 1,
            code: line.trim().substring(0, 100),
          });
        }
      }
    }

    issues.push(...this.checkCodeComplexity(code, language));
    issues.push(...this.checkResourceAbuse(code, language));

    const score = this.calculateSecurityScore(issues);
    const safe = score >= 70 && !issues.some(i => i.severity === 'critical');

    return {
      safe,
      issues,
      score,
      scannedAt: new Date(),
    };
  }

  private getSeverity(patternSource: string): SecurityIssue['severity'] {
    const criticalPatterns = ['exec', 'eval', 'system', 'subprocess', 'unsafe', '__import__'];
    const highPatterns = ['process', 'require', 'import.*child_process', 'os\\.', 'syscall'];
    const mediumPatterns = ['Function', '__proto__', 'constructor', 'global'];

    for (const p of criticalPatterns) {
      if (patternSource.toLowerCase().includes(p)) return 'critical';
    }
    for (const p of highPatterns) {
      if (patternSource.toLowerCase().includes(p)) return 'high';
    }
    for (const p of mediumPatterns) {
      if (patternSource.toLowerCase().includes(p)) return 'medium';
    }
    return 'low';
  }

  private checkCodeComplexity(code: string, _language: SupportedLanguage): SecurityIssue[] {
    const issues: SecurityIssue[] = [];
    const lines = code.split('\n');

    if (lines.length > 1000) {
      issues.push({
        severity: 'medium',
        type: 'complexity',
        message: `Code exceeds recommended length (${lines.length} lines)`,
      });
    }

    const nestedLoopPattern = /(?:for|while|do).*(?:for|while|do)/gi;
    if (nestedLoopPattern.test(code)) {
      const nestedCount = (code.match(/(?:for|while|do)/gi) || []).length;
      if (nestedCount > 5) {
        issues.push({
          severity: 'low',
          type: 'complexity',
          message: `High loop count detected (${nestedCount} loops) - potential performance issue`,
        });
      }
    }

    return issues;
  }

  private checkResourceAbuse(code: string, language: SupportedLanguage): SecurityIssue[] {
    const issues: SecurityIssue[] = [];

    const infiniteLoopPatterns = [
      /while\s*\(\s*(?:true|1)\s*\)/gi,
      /for\s*\(\s*;\s*;\s*\)/gi,
      /loop\s*\{/gi,
    ];

    for (const pattern of infiniteLoopPatterns) {
      if (pattern.test(code)) {
        issues.push({
          severity: 'high',
          type: 'resource_abuse',
          message: 'Potential infinite loop detected',
        });
        break;
      }
    }

    const memoryPatterns: Record<SupportedLanguage, RegExp[]> = {
      javascript: [
        /new\s+Array\s*\(\s*\d{7,}\s*\)/gi,
        /\.fill\s*\([^)]*\)\s*\.map/gi,
      ],
      typescript: [
        /new\s+Array\s*\(\s*\d{7,}\s*\)/gi,
        /\.fill\s*\([^)]*\)\s*\.map/gi,
      ],
      python: [
        /range\s*\(\s*\d{9,}\s*\)/gi,
        /\[\s*\w+\s*\]\s*\*\s*\d{7,}/gi,
      ],
      go: [
        /make\s*\(\s*\[\s*\]\s*\w+\s*,\s*\d{7,}/gi,
      ],
      rust: [
        /vec!\s*\[\s*\w+\s*;\s*\d{7,}/gi,
      ],
    };

    const langPatterns = memoryPatterns[language] || [];
    for (const pattern of langPatterns) {
      if (pattern.test(code)) {
        issues.push({
          severity: 'high',
          type: 'resource_abuse',
          message: 'Potential memory exhaustion attack detected',
        });
        break;
      }
    }

    return issues;
  }

  private calculateSecurityScore(issues: SecurityIssue[]): number {
    let score = 100;
    
    for (const issue of issues) {
      switch (issue.severity) {
        case 'critical':
          score -= 50;
          break;
        case 'high':
          score -= 25;
          break;
        case 'medium':
          score -= 10;
          break;
        case 'low':
          score -= 5;
          break;
      }
    }

    return Math.max(0, score);
  }

  sanitize(code: string, language: SupportedLanguage): string {
    let sanitized = code;

    sanitized = sanitized.replace(/\/\*[\s\S]*?\*\//g, '');
    
    if (language === 'python') {
      sanitized = sanitized.replace(/'''[\s\S]*?'''/g, '');
      sanitized = sanitized.replace(/"""[\s\S]*?"""/g, '');
    }

    sanitized = sanitized.replace(/\0/g, '');
    sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

    const maxLength = 100000;
    if (sanitized.length > maxLength) {
      sanitized = sanitized.substring(0, maxLength);
    }

    return sanitized;
  }

  hashCode(code: string): string {
    return crypto.createHash('sha256').update(code).digest('hex');
  }
}

export const securityScanner = new SecurityScanner();
