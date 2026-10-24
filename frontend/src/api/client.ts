import {
  User,
  Account,
  AuditEvent,
  MetricsSummary,
  PolicyConfig,
  ReplayScenarioInfo,
  ReplayRunResult,
  IntentGraphData
} from '../types';

const API_BASE = '/api';

export const api = {
  // Demo Identities
  async getDemoUsers(): Promise<User[]> {
    const res = await fetch(`${API_BASE}/auth/demo-users`);
    if (!res.ok) throw new Error('Failed to load demo identities');
    return res.json();
  },

  // Protected & Vulnerable Banking Endpoints
  async getProtectedAccount(accountId: string, token: string): Promise<Account> {
    const res = await fetch(`${API_BASE}/protected/accounts/${accountId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const err = await res.json();
      throw err;
    }
    return res.json();
  },

  async getVulnerableAccount(accountId: string, token: string): Promise<any> {
    const res = await fetch(`${API_BASE}/vulnerable/accounts/${accountId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const err = await res.json();
      throw err;
    }
    return res.json();
  },

  // Audit Store & Metrics
  async getAuditEvents(filters?: {
    identity?: string;
    decision?: string;
    reason_code?: string;
    endpoint?: string;
    limit?: number;
  }): Promise<AuditEvent[]> {
    const params = new URLSearchParams();
    if (filters?.identity) params.set('identity', filters.identity);
    if (filters?.decision) params.set('decision', filters.decision);
    if (filters?.reason_code) params.set('reason_code', filters.reason_code);
    if (filters?.endpoint) params.set('endpoint', filters.endpoint);
    if (filters?.limit) params.set('limit', filters.limit.toString());

    const url = `${API_BASE}/audit/events${params.toString() ? '?' + params.toString() : ''}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to load audit events');
    return res.json();
  },

  async getAuditMetrics(): Promise<MetricsSummary> {
    const res = await fetch(`${API_BASE}/audit/metrics`);
    if (!res.ok) throw new Error('Failed to load audit metrics');
    return res.json();
  },

  async clearAuditEvents(): Promise<any> {
    const res = await fetch(`${API_BASE}/audit/events`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to clear audit events');
    return res.json();
  },

  // Intent Graph
  async getIntentGraph(): Promise<IntentGraphData> {
    const res = await fetch(`${API_BASE}/graph`);
    if (!res.ok) throw new Error('Failed to load intent graph');
    return res.json();
  },

  // Policy Configuration
  async getPolicy(): Promise<PolicyConfig> {
    const res = await fetch(`${API_BASE}/policy`);
    if (!res.ok) throw new Error('Failed to load policy');
    return res.json();
  },

  async updatePolicy(config: Partial<PolicyConfig>, token: string): Promise<PolicyConfig> {
    const res = await fetch(`${API_BASE}/policy`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(config)
    });
    if (!res.ok) {
      const err = await res.json();
      throw err;
    }
    return res.json();
  },

  async resetPolicy(): Promise<PolicyConfig> {
    const res = await fetch(`${API_BASE}/policy/reset`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to reset policy defaults');
    return res.json();
  },

  // Attack Replay Lab
  async getReplayScenarios(): Promise<ReplayScenarioInfo[]> {
    const res = await fetch(`${API_BASE}/replay/scenarios`);
    if (!res.ok) throw new Error('Failed to load replay scenarios');
    return res.json();
  },

  async runReplayScenario(scenarioId: string): Promise<ReplayRunResult> {
    const res = await fetch(`${API_BASE}/replay/run/${scenarioId}`, { method: 'POST' });
    if (!res.ok) {
      const err = await res.json();
      throw err;
    }
    return res.json();
  },

  async runAllReplayScenarios(): Promise<ReplayRunResult[]> {
    const res = await fetch(`${API_BASE}/replay/run-all`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to execute all replay scenarios');
    return res.json();
  },

  async resetDemoState(): Promise<any> {
    const res = await fetch(`${API_BASE}/replay/reset`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to reset demo state');
    return res.json();
  }
};
