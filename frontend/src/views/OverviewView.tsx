import React from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Activity,
  ArrowRight,
  Lock,
  Layers,
  Database,
  CheckCircle2,
  AlertOctagon
} from 'lucide-react';
import { MetricsSummary, AuditEvent, User } from '../types';
import { DecisionBadge } from '../components/DecisionBadge';
import { ReasonCodeBadge } from '../components/ReasonCodeBadge';
import { LiveAccessSandbox } from '../components/LiveAccessSandbox';
import { formatLocalTimestamp } from '../utils/date';

interface OverviewViewProps {
  metrics: MetricsSummary | null;
  recentEvents: AuditEvent[];
  currentUser: User | null;
  onRefreshData: () => void;
  onNavigate: (tab: any) => void;
  onSelectEventForInvestigation: (event: AuditEvent) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  metrics,
  recentEvents,
  currentUser,
  onRefreshData,
  onNavigate,
  onSelectEventForInvestigation
}) => {
  const total = metrics?.total_requests || 0;
  const allowed = metrics?.allowed_count || 0;
  const alerted = metrics?.alerted_count || 0;
  const blocked = metrics?.blocked_count || 0;
  const disclosuresPrevented = metrics?.unauthorized_disclosures_prevented || 0;

  const allowPct = total > 0 ? ((allowed / total) * 100).toFixed(1) : '0.0';
  const alertPct = total > 0 ? ((alerted / total) * 100).toFixed(1) : '0.0';
  const blockPct = total > 0 ? ((blocked / total) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      {/* Security Invariant Guarantee Banner */}
      <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="p-2 rounded-md bg-teal-500/10 border border-teal-500/20 text-teal-400 shrink-0 mt-0.5">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono tracking-wider uppercase font-semibold text-zinc-400">
                Core Security Invariant
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                ACTIVE & ENFORCED
              </span>
            </div>
            <p className="text-sm font-medium text-zinc-100 mt-1">
              “Behavioural analysis must never override failed authentication or authorization.”
            </p>
            <p className="text-xs text-zinc-400 mt-0.5">
              Mandatory authentication, object ownership (BOLA/IDOR), and tenant isolation checks are evaluated server-side before behavioural scoring.
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigate('replay')}
          className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-teal-600 hover:bg-teal-500 rounded-md transition-colors shrink-0 cursor-pointer shadow-xs"
        >
          <span>Launch Replay Lab</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Requests */}
        <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">Total Recorded Requests</span>
            <Activity className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-zinc-100 tracking-tight font-mono">{total}</span>
            <div className="flex items-center gap-2 mt-1 text-[11px] text-zinc-400">
              <span>Mode:</span>
              <span className="font-mono font-medium text-zinc-300 uppercase">{metrics?.active_policy_mode || 'enforcement'}</span>
            </div>
          </div>
        </div>

        {/* Allowed Requests */}
        <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">Authorized Requests</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-emerald-400 tracking-tight font-mono">{allowed}</span>
              <span className="text-xs font-mono text-zinc-500">({allowPct}%)</span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">Full policy validation satisfied</p>
          </div>
        </div>

        {/* Alerted Requests */}
        <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">Behavioural Alerts</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-amber-400 tracking-tight font-mono">{alerted}</span>
              <span className="text-xs font-mono text-zinc-500">({alertPct}%)</span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">Flagged in monitor-only mode</p>
          </div>
        </div>

        {/* Blocked Requests */}
        <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">Enforced Blocks</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-rose-400 tracking-tight font-mono">{blocked}</span>
              <span className="text-xs font-mono text-zinc-500">({blockPct}%)</span>
            </div>
            <p className="text-[11px] text-rose-400/90 font-medium mt-1">
              {disclosuresPrevented} BOLA / tenant leaks prevented
            </p>
          </div>
        </div>
      </div>

      {/* Logical Request Pipeline Breakdown */}
      <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08]">
        <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Layers className="w-4 h-4 text-teal-400" />
          Logical Request Pipeline Architecture
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-7 gap-2.5 text-center text-xs">
          <div className="p-3 rounded-lg bg-black/30 border border-white/[0.06] flex flex-col justify-center">
            <span className="font-mono text-[10px] text-zinc-500 uppercase font-semibold">Stage 1</span>
            <span className="font-medium text-zinc-200 mt-0.5">Request Entry</span>
            <span className="text-[10px] text-zinc-500 mt-1">TLS / Ingress Gateway</span>
          </div>

          <div className="p-3 rounded-lg bg-black/30 border border-white/[0.06] flex flex-col justify-center">
            <span className="font-mono text-[10px] text-zinc-500 uppercase font-semibold">Stage 2</span>
            <span className="font-medium text-zinc-200 mt-0.5">Authentication</span>
            <span className="text-[10px] text-zinc-500 mt-1">Server Token Validation</span>
          </div>

          <div className="p-3 rounded-lg bg-black/30 border border-white/[0.06] flex flex-col justify-center">
            <span className="font-mono text-[10px] text-zinc-500 uppercase font-semibold">Stage 3</span>
            <span className="font-medium text-zinc-200 mt-0.5">Function Auth</span>
            <span className="text-[10px] text-zinc-500 mt-1">FLAC Role Permissions</span>
          </div>

          <div className="p-3 rounded-lg bg-teal-500/[0.06] border border-teal-500/30 flex flex-col justify-center">
            <span className="font-mono text-[10px] text-teal-400 uppercase font-bold">Stage 4 (Mandatory)</span>
            <span className="font-semibold text-teal-200 mt-0.5">Object-Level Auth</span>
            <span className="text-[10px] text-teal-400/80 mt-1">BOLA & Tenant Boundary</span>
          </div>

          <div className="p-3 rounded-lg bg-black/30 border border-white/[0.06] flex flex-col justify-center">
            <span className="font-mono text-[10px] text-zinc-500 uppercase font-semibold">Stage 5</span>
            <span className="font-medium text-zinc-200 mt-0.5">Intent Graph</span>
            <span className="text-[10px] text-zinc-500 mt-1">Behavioural Signals</span>
          </div>

          <div className="p-3 rounded-lg bg-black/30 border border-white/[0.06] flex flex-col justify-center">
            <span className="font-mono text-[10px] text-zinc-500 uppercase font-semibold">Stage 6</span>
            <span className="font-medium text-zinc-200 mt-0.5">Policy Engine</span>
            <span className="text-[10px] text-zinc-500 mt-1">ALLOW / ALERT / BLOCK</span>
          </div>

          <div className="p-3 rounded-lg bg-black/30 border border-white/[0.06] flex flex-col justify-center">
            <span className="font-mono text-[10px] text-zinc-500 uppercase font-semibold">Stage 7</span>
            <span className="font-medium text-zinc-200 mt-0.5">Audit Store</span>
            <span className="text-[10px] text-zinc-500 mt-1">Persistent SQLite Trail</span>
          </div>
        </div>
      </div>

      {/* Interactive Live Access Sandbox */}
      <LiveAccessSandbox
        currentUser={currentUser}
        onRefreshData={onRefreshData}
      />

      {/* Top Reason Codes & Recent Security Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Reason Codes */}
        <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08] flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider mb-3">
              Distribution by Reason Code
            </h3>
            {metrics?.top_reason_codes && metrics.top_reason_codes.length > 0 ? (
              <div className="space-y-2.5">
                {metrics.top_reason_codes.map((item) => (
                  <div key={item.code} className="flex items-center justify-between text-xs">
                    <ReasonCodeBadge reasonCode={item.code} />
                    <span className="font-mono font-semibold text-zinc-300">{item.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-zinc-500">
                No events recorded yet. Run a replay scenario to generate live data.
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-zinc-400">
            <span>Mandatory denials: <strong className="text-zinc-200 font-mono">{metrics?.mandatory_denials || 0}</strong></span>
            <span>Behavioural blocks: <strong className="text-zinc-200 font-mono">{metrics?.behavioural_blocks || 0}</strong></span>
          </div>
        </div>

        {/* Recent Events Table */}
        <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08] lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">
              Recent Security Audit Events
            </h3>
            <button
              onClick={() => onNavigate('monitor')}
              className="text-xs text-teal-400 hover:text-teal-300 font-medium flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-zinc-400 uppercase tracking-wider border-b border-white/[0.06] pb-2">
                <tr>
                  <th className="py-2.5 font-medium">Timestamp</th>
                  <th className="py-2.5 font-medium">Identity</th>
                  <th className="py-2.5 font-medium">Endpoint</th>
                  <th className="py-2.5 font-medium">Decision</th>
                  <th className="py-2.5 font-medium">Reason Code</th>
                  <th className="py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {recentEvents.slice(0, 6).map((evt) => (
                  <tr key={evt.event_id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-2.5 font-mono text-zinc-300 text-[11px]">
                      {formatLocalTimestamp(evt.timestamp)}
                    </td>
                    <td className="py-2.5 font-medium text-zinc-200">
                      {evt.identity}
                      {evt.tenant_id && <span className="text-[10px] text-zinc-500 ml-1 font-mono">({evt.tenant_id})</span>}
                    </td>
                    <td className="py-2.5 font-mono text-zinc-400 text-[11px] truncate max-w-[140px]">
                      {evt.endpoint}
                    </td>
                    <td className="py-2.5">
                      <DecisionBadge decision={evt.final_decision} size="sm" />
                    </td>
                    <td className="py-2.5">
                      <ReasonCodeBadge reasonCode={evt.reason_code} />
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => onSelectEventForInvestigation(evt)}
                        className="text-[11px] text-teal-400 hover:text-teal-300 font-medium cursor-pointer"
                      >
                        Investigate
                      </button>
                    </td>
                  </tr>
                ))}
                {recentEvents.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-zinc-500 text-xs">
                      No security audit events recorded. Use Attack Replay Lab or test endpoints to generate activity.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
