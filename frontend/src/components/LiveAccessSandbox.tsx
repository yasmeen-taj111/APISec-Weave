import React, { useState } from 'react';
import {
  Send,
  ShieldCheck,
  ShieldAlert,
  Lock,
  ArrowRight,
  Terminal,
  Zap,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Building,
  User,
  Key
} from 'lucide-react';
import { User as UserType } from '../types';
import { DecisionBadge } from './DecisionBadge';
import { ReasonCodeBadge } from './ReasonCodeBadge';

interface LiveAccessSandboxProps {
  currentUser: UserType | null;
  onRefreshData: () => void;
}

export const LiveAccessSandbox: React.FC<LiveAccessSandboxProps> = ({
  currentUser,
  onRefreshData
}) => {
  const [targetResource, setTargetResource] = useState<string>('ACC-1001');
  const [endpointType, setEndpointType] = useState<'protected' | 'vulnerable'>('protected');
  const [isAdminAction, setIsAdminAction] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<any>(null);

  const testTargets = [
    { id: 'ACC-1001', label: "Alice's Checking (ACC-1001)", owner: 'alice', tenant: 'tenant-alpha' },
    { id: 'ACC-1002', label: "Alice's Savings (ACC-1002)", owner: 'alice', tenant: 'tenant-alpha' },
    { id: 'ACC-2001', label: "Bob's Checking (ACC-2001)", owner: 'bob', tenant: 'tenant-alpha' },
    { id: 'ACC-2002', label: "Bob's Investment (ACC-2002)", owner: 'bob', tenant: 'tenant-alpha' },
    { id: 'ACC-3001', label: "Carol's Checking (ACC-3001)", owner: 'carol', tenant: 'tenant-beta' },
    { id: 'ACC-9001', label: "Eve's Checking (ACC-9001)", owner: 'eve_attacker', tenant: 'tenant-alpha' }
  ];

  const handleExecute = async () => {
    if (!currentUser) return;
    setLoading(true);
    setResult(null);

    const token = currentUser.demo_token || `demo-token-${currentUser.username}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`
    };

    try {
      let url = '';
      let method = 'GET';

      if (isAdminAction) {
        url = '/api/protected/admin-policy-action';
        method = 'POST';
      } else {
        url = endpointType === 'protected'
          ? `/api/protected/accounts/${targetResource}`
          : `/api/vulnerable/accounts/${targetResource}`;
      }

      const res = await fetch(url, { method, headers });
      const status = res.status;
      const data = await res.json().catch(() => ({}));

      const decision = res.headers.get('X-APISec-Decision') || (status === 200 ? 'ALLOW' : 'BLOCK');
      const reasonCode = res.headers.get('X-APISec-Reason') || data?.detail?.reason_code || (status === 200 ? 'AUTHORIZED_REQUEST' : 'BLOCKED');

      setResult({
        status,
        url,
        method,
        decision,
        reasonCode,
        data,
        isVulnerableBaseline: endpointType === 'vulnerable' && !isAdminAction
      });

      onRefreshData();
    } catch (err: any) {
      setResult({
        status: 500,
        error: err.message || 'Request failed'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08] shadow-xs space-y-4">
      {/* Sandbox Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.06] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-md bg-teal-500/10 border border-teal-500/20 text-teal-400">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-zinc-100 tracking-wide uppercase">
              Interactive Access Sandbox & Identity Evaluation
            </h3>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Simulate live API calls across identities and inspect server-side policy evaluation in real time.
            </p>
          </div>
        </div>

        {/* Active Identity Pill */}
        {currentUser && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-black/40 border border-white/[0.08] text-xs">
            <User className="w-3.5 h-3.5 text-zinc-400" />
            <span className="text-zinc-500 text-[11px]">Identity:</span>
            <span className="font-semibold text-zinc-100">{currentUser.full_name}</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-300">
              {currentUser.role}
            </span>
            <span className="text-[10px] font-mono text-zinc-500">
              {currentUser.tenant_id}
            </span>
          </div>
        )}
      </div>

      {/* Control Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {/* Selection: Target Action / Resource */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider block">
            Target Operation
          </label>
          <div className="flex gap-1.5 mb-2">
            <button
              type="button"
              onClick={() => setIsAdminAction(false)}
              className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                !isAdminAction
                  ? 'bg-white/[0.08] border-white/20 text-white'
                  : 'bg-black/30 border-white/[0.06] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Account Object (BOLA)
            </button>
            <button
              type="button"
              onClick={() => setIsAdminAction(true)}
              className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                isAdminAction
                  ? 'bg-white/[0.08] border-white/20 text-white'
                  : 'bg-black/30 border-white/[0.06] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Admin Operation (FLAC)
            </button>
          </div>

          {!isAdminAction ? (
            <select
              value={targetResource}
              onChange={(e) => setTargetResource(e.target.value)}
              className="w-full bg-[#0c0e14] border border-white/[0.08] rounded-md px-3 py-2 text-zinc-200 focus:outline-none focus:border-zinc-500 cursor-pointer text-xs"
            >
              {testTargets.map((t) => (
                <option key={t.id} value={t.id} className="bg-zinc-900 text-zinc-200">
                  {t.label} • Owner: {t.owner} ({t.tenant})
                </option>
              ))}
            </select>
          ) : (
            <div className="p-2.5 rounded-md bg-zinc-900/60 border border-white/[0.08] text-[11px] text-zinc-300">
              Endpoint: <code className="text-teal-400 font-mono">POST /api/protected/admin-policy-action</code>
              <div className="text-[10px] text-zinc-500 mt-1">
                Requires <strong className="text-zinc-300">security_admin</strong> role (FLAC check). Regular customers will be rejected.
              </div>
            </div>
          )}
        </div>

        {/* Engine Target: Protected vs Vulnerable */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider block">
            Target Execution Engine
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isAdminAction}
              onClick={() => setEndpointType('protected')}
              className={`p-2.5 rounded-md border text-left transition-all cursor-pointer disabled:opacity-40 ${
                endpointType === 'protected' || isAdminAction
                  ? 'bg-teal-500/[0.06] border-teal-500/40 text-teal-300'
                  : 'bg-black/30 border-white/[0.06] text-zinc-400 hover:border-white/10'
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold text-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                <span>Protected API</span>
              </div>
              <p className="text-[10px] text-zinc-400 mt-0.5">Enforces full firewall pipeline</p>
            </button>

            <button
              type="button"
              disabled={isAdminAction}
              onClick={() => setEndpointType('vulnerable')}
              className={`p-2.5 rounded-md border text-left transition-all cursor-pointer disabled:opacity-40 ${
                endpointType === 'vulnerable' && !isAdminAction
                  ? 'bg-rose-500/[0.06] border-rose-500/40 text-rose-300'
                  : 'bg-black/30 border-white/[0.06] text-zinc-400 hover:border-white/10'
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold text-xs">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                <span>Vulnerable Baseline</span>
              </div>
              <p className="text-[10px] text-zinc-400 mt-0.5">BOLA flaw: leaks data</p>
            </button>
          </div>
        </div>

        {/* Execution Trigger */}
        <div className="flex flex-col justify-end">
          <button
            onClick={handleExecute}
            disabled={loading || !currentUser}
            className="w-full py-2.5 px-4 rounded-md bg-teal-600 hover:bg-teal-500 active:scale-[0.99] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 shadow-sm"
          >
            <Send className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Evaluating Request...' : 'Send Live Request'}</span>
          </button>
          <div className="text-[10px] text-zinc-500 text-center mt-1.5">
            Evaluates against <span className="text-zinc-400 font-mono">{currentUser?.username}</span> session
          </div>
        </div>
      </div>

      {/* Live Result Inspector */}
      {result && (
        <div className="p-4 rounded-lg bg-black/40 border border-white/[0.08] space-y-3 pt-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-white/[0.06] text-zinc-200">
                {result.method} {result.url}
              </span>
              <span
                className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
                  result.status === 200
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                }`}
              >
                HTTP {result.status}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {result.decision && <DecisionBadge decision={result.decision} size="sm" />}
              {result.reasonCode && <ReasonCodeBadge reasonCode={result.reasonCode} />}
            </div>
          </div>

          {/* Outcome Narrative */}
          <div className="text-xs">
            {result.status === 200 && !result.isVulnerableBaseline && (
              <div className="p-3 rounded-md bg-emerald-500/[0.06] border border-emerald-500/20 text-emerald-300 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong className="text-emerald-200">Access Authorized (200 OK):</strong> {currentUser?.username} legitimately owns this resource (or has administrative authorization). The request satisfied all mandatory identity, ownership, and tenant policies.
                </div>
              </div>
            )}

            {result.status === 200 && result.isVulnerableBaseline && (
              <div className="p-3 rounded-md bg-rose-500/[0.08] border border-rose-500/30 text-rose-300 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong className="text-rose-200">BOLA Flaw Confirmed (Vulnerable Baseline):</strong> The vulnerable baseline accepted {currentUser?.username}'s token without verifying object ownership and returned confidential financial data owned by <strong className="text-white underline">{result.data?.actual_resource_owner}</strong>!
                </div>
              </div>
            )}

            {result.status === 403 && (
              <div className="p-3 rounded-md bg-rose-500/[0.06] border border-rose-500/20 text-rose-300 flex items-start gap-2.5">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong className="text-rose-200">Firewall Blocked Access (403 Forbidden):</strong> {result.data?.detail?.error || 'Access denied by APISec Weave policy.'}
                </div>
              </div>
            )}

            {result.status === 401 && (
              <div className="p-3 rounded-md bg-rose-500/[0.06] border border-rose-500/20 text-rose-300 flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <strong className="text-rose-200">Authentication Failed (401 Unauthorized):</strong> Invalid or missing credentials.
                </div>
              </div>
            )}
          </div>

          {/* Raw JSON Payload Snippet */}
          <div className="overflow-x-auto max-h-44 rounded-md bg-[#0a0c12] p-3 font-mono text-[11px] text-zinc-300 border border-white/[0.06]">
            <pre>{JSON.stringify(result.data, null, 2)}</pre>
          </div>
        </div>
      )}
    </div>
  );
};
