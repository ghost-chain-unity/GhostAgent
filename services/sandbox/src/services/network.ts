import type { Logger } from 'pino';
import type { NetworkConfig } from '../config/limits.js';

export class NetworkAccessDeniedError extends Error {
  constructor(
    message: string,
    public readonly host: string,
    public readonly reason: 'not_whitelisted' | 'dns_blocked' | 'timeout' | 'connection_limit'
  ) {
    super(message);
    this.name = 'NetworkAccessDeniedError';
  }
}

export interface NetworkIsolationConfig {
  config: NetworkConfig;
  logger: Logger;
}

export interface ConnectionTracker {
  host: string;
  connectionCount: number;
  lastAccess: Date;
  bytesTransferred: number;
}

export class NetworkIsolation {
  private readonly config: NetworkConfig;
  private readonly logger: Logger;
  private readonly connections: Map<string, ConnectionTracker> = new Map();
  private readonly hostnameCache: Map<string, { allowed: boolean; checkedAt: Date }> = new Map();
  private readonly cacheExpiryMs = 60000;

  constructor({ config, logger }: NetworkIsolationConfig) {
    this.config = config;
    this.logger = logger;
  }

  isNetworkEnabled(): boolean {
    return this.config.enabled;
  }

  isHostAllowed(hostname: string): boolean {
    if (!this.config.enabled) {
      return false;
    }

    if (this.config.allowedHosts.length === 0) {
      return true;
    }

    const cached = this.hostnameCache.get(hostname);
    if (cached && Date.now() - cached.checkedAt.getTime() < this.cacheExpiryMs) {
      return cached.allowed;
    }

    const allowed = this.config.allowedHosts.some((pattern) => {
      if (pattern.startsWith('*.')) {
        const suffix = pattern.slice(1);
        return hostname.endsWith(suffix) || hostname === pattern.slice(2);
      }
      return hostname === pattern;
    });

    this.hostnameCache.set(hostname, { allowed, checkedAt: new Date() });
    
    this.logger.debug({ hostname, allowed }, 'Host access check');
    return allowed;
  }

  validateHostAccess(hostname: string): void {
    if (!this.isHostAllowed(hostname)) {
      throw new NetworkAccessDeniedError(
        `Network access to ${hostname} is not allowed`,
        hostname,
        'not_whitelisted'
      );
    }

    const tracker = this.connections.get(hostname);
    if (tracker && tracker.connectionCount >= this.config.maxConnectionsPerHost) {
      throw new NetworkAccessDeniedError(
        `Connection limit exceeded for ${hostname}`,
        hostname,
        'connection_limit'
      );
    }
  }

  trackConnection(hostname: string): void {
    let tracker = this.connections.get(hostname);
    
    if (!tracker) {
      tracker = {
        host: hostname,
        connectionCount: 0,
        lastAccess: new Date(),
        bytesTransferred: 0,
      };
      this.connections.set(hostname, tracker);
    }

    tracker.connectionCount++;
    tracker.lastAccess = new Date();
  }

  releaseConnection(hostname: string): void {
    const tracker = this.connections.get(hostname);
    if (tracker && tracker.connectionCount > 0) {
      tracker.connectionCount--;
    }
  }

  recordBytesTransferred(hostname: string, bytes: number): void {
    const tracker = this.connections.get(hostname);
    if (tracker) {
      tracker.bytesTransferred += bytes;
    }
  }

  getNetworkEnvVars(): Record<string, string> {
    const env: Record<string, string> = {};

    if (!this.config.enabled) {
      env.SANDBOX_NETWORK_DISABLED = 'true';
    } else {
      env.SANDBOX_NETWORK_ENABLED = 'true';
      
      if (this.config.allowedHosts.length > 0) {
        env.SANDBOX_ALLOWED_HOSTS = this.config.allowedHosts.join(',');
      }

      if (this.config.dnsServers.length > 0) {
        env.SANDBOX_DNS_SERVERS = this.config.dnsServers.join(',');
      }

      env.HTTP_TIMEOUT = String(this.config.connectionTimeoutMs);
      env.HTTPS_TIMEOUT = String(this.config.connectionTimeoutMs);
    }

    return env;
  }

  getProxyConfig(): { http?: string; https?: string; noProxy?: string } | null {
    if (!this.config.enabled) {
      return {
        http: '',
        https: '',
        noProxy: '*',
      };
    }

    return null;
  }

  getIptablesRules(): string[] {
    const rules: string[] = [];

    if (!this.config.enabled) {
      rules.push('-A OUTPUT -j DROP');
      return rules;
    }

    rules.push('-A OUTPUT -o lo -j ACCEPT');

    for (const host of this.config.allowedHosts) {
      if (host.startsWith('*.')) {
        continue;
      }
      rules.push(`-A OUTPUT -d ${host} -j ACCEPT`);
    }

    for (const dns of this.config.dnsServers) {
      rules.push(`-A OUTPUT -d ${dns} -p udp --dport 53 -j ACCEPT`);
      rules.push(`-A OUTPUT -d ${dns} -p tcp --dport 53 -j ACCEPT`);
    }

    rules.push('-A OUTPUT -p tcp --dport 80 -j ACCEPT');
    rules.push('-A OUTPUT -p tcp --dport 443 -j ACCEPT');

    return rules;
  }

  getDnsConfig(): string {
    if (this.config.dnsServers.length === 0) {
      return '';
    }

    const lines = this.config.dnsServers.map((server) => `nameserver ${server}`);
    return lines.join('\n');
  }

  getConnectionStats(): {
    totalConnections: number;
    activeConnections: number;
    totalBytesTransferred: number;
    hostStats: ConnectionTracker[];
  } {
    let totalConnections = 0;
    let activeConnections = 0;
    let totalBytesTransferred = 0;
    const hostStats: ConnectionTracker[] = [];

    for (const tracker of this.connections.values()) {
      totalConnections++;
      if (tracker.connectionCount > 0) {
        activeConnections += tracker.connectionCount;
      }
      totalBytesTransferred += tracker.bytesTransferred;
      hostStats.push({ ...tracker });
    }

    return {
      totalConnections,
      activeConnections,
      totalBytesTransferred,
      hostStats,
    };
  }

  resetConnections(): void {
    this.connections.clear();
    this.logger.debug('Connection tracking reset');
  }

  clearHostnameCache(): void {
    this.hostnameCache.clear();
    this.logger.debug('Hostname cache cleared');
  }

  createNetworkNamespaceScript(): string {
    if (!this.config.enabled) {
      return `
# Disable all network access
unshare --net --map-root-user /bin/sh -c "$@"
`;
    }

    return `
# Create network namespace with limited access
unshare --net --map-root-user /bin/sh -c "
  # Bring up loopback
  ip link set lo up
  
  # Apply DNS configuration
  echo '${this.getDnsConfig()}' > /etc/resolv.conf
  
  # Execute the command
  $@
"
`;
  }

  getTimeoutMs(): number {
    return this.config.connectionTimeoutMs;
  }

  getAllowedHosts(): string[] {
    return [...this.config.allowedHosts];
  }

  addAllowedHost(host: string): void {
    if (!this.config.allowedHosts.includes(host)) {
      this.config.allowedHosts.push(host);
      this.hostnameCache.delete(host);
      this.logger.info({ host }, 'Added allowed host');
    }
  }

  removeAllowedHost(host: string): boolean {
    const index = this.config.allowedHosts.indexOf(host);
    if (index > -1) {
      this.config.allowedHosts.splice(index, 1);
      this.hostnameCache.delete(host);
      this.logger.info({ host }, 'Removed allowed host');
      return true;
    }
    return false;
  }
}

export class NetworkMonitor {
  private readonly logger: Logger;
  private readonly bytesIn: Map<string, number> = new Map();
  private readonly bytesOut: Map<string, number> = new Map();
  private readonly requestCounts: Map<string, number> = new Map();

  constructor(logger: Logger) {
    this.logger = logger;
  }

  recordIncomingBytes(jobId: string, bytes: number): void {
    const current = this.bytesIn.get(jobId) || 0;
    this.bytesIn.set(jobId, current + bytes);
  }

  recordOutgoingBytes(jobId: string, bytes: number): void {
    const current = this.bytesOut.get(jobId) || 0;
    this.bytesOut.set(jobId, current + bytes);
  }

  recordRequest(jobId: string): void {
    const current = this.requestCounts.get(jobId) || 0;
    this.requestCounts.set(jobId, current + 1);
  }

  getJobNetworkStats(jobId: string): {
    bytesIn: number;
    bytesOut: number;
    requestCount: number;
  } {
    return {
      bytesIn: this.bytesIn.get(jobId) || 0,
      bytesOut: this.bytesOut.get(jobId) || 0,
      requestCount: this.requestCounts.get(jobId) || 0,
    };
  }

  clearJobStats(jobId: string): void {
    this.bytesIn.delete(jobId);
    this.bytesOut.delete(jobId);
    this.requestCounts.delete(jobId);
  }

  getTotalStats(): {
    totalBytesIn: number;
    totalBytesOut: number;
    totalRequests: number;
    jobCount: number;
  } {
    let totalBytesIn = 0;
    let totalBytesOut = 0;
    let totalRequests = 0;

    for (const bytes of this.bytesIn.values()) {
      totalBytesIn += bytes;
    }
    for (const bytes of this.bytesOut.values()) {
      totalBytesOut += bytes;
    }
    for (const count of this.requestCounts.values()) {
      totalRequests += count;
    }

    return {
      totalBytesIn,
      totalBytesOut,
      totalRequests,
      jobCount: this.bytesIn.size,
    };
  }
}
