import React, { useState } from 'react';
import {
  Search,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Clock,
  Layers,
  User,
  ArrowRight,
  Database,
  ExternalLink,
  Info
} from 'lucide-react';
import { AuditEvent } from '../types';
import { DecisionBadge } from '../components/DecisionBadge';
import { ReasonCodeBadge } from '../components/ReasonCodeBadge';
import { formatLocalTimestamp } from '../utils/date';

interface InvestigationViewProps {
  events: AuditEvent[];
  initialEvent?: AuditEvent | null;
}

export const InvestigationView: React.FC<InvestigationViewProps> = ({
  events,
  initialEvent
}) => {
  const identities = Array.from(new Set(events.map((e) => e.identity))).filter(Boolean);
  const [selectedIdentity, setSelectedIdentity] = useState<string>(
    initialEvent?.identity || identities[0] || 'eve_attacker'
  );

  const identityEvents = events
    .filter((e) => e.identity === selectedIdentity)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  const totalRequests = identityEvents.length;
  const blocks = identityEvents.filter((e) => e.final_decision === 'BLOCK').length;
  const alerts = identityEvents.filter((e) => e.final_decision === 'ALERT').length;
  const uniqueResources = Array.from(new Set(identityEvents.map((e) => e.resource_id).filter(Boolean)));
  const crossCustomerAttempts = identityEvents.filter(
    (e) => e.resource_owner && e.resource_owner !== selectedIdentity
  ).length;

  const riskScore = Math.min(100, blocks * 25 + alerts * 10);

  return (
    <div className="space-y-6">
      {/* Identity Selector & Threat Summary Header */}
      <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <span className="text-[10px] font-mono text-zinc-500 uppercase font-semibold">Incident Investigation</span>
          <div className="flex items-center gap-3 mt-1">
            <h2 className="text-lg font-bold text-zinc-100">Investigate Threat Actor Profile</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400 font-medium">Select Identity:</span>
              <select
                value={selectedIdentity}
                onChange={(e) => setSelectedIdentity(e.target.value)}
                className="bg-[#0a0c12] text-xs font-semibold text-teal-300 border border-white/[0.08] rounded-md px-3 py-1.5 focus:outline-none focus:border-zinc-500 cursor-pointer"
              >
                {identities.map((id) => (
                  <option key={id} value={id} className="bg-zinc-900 text-zinc-200">
                    {id}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Calculated Threat Score */}
        <div className="flex items-center gap-4 bg-black/40 p-3 rounded-lg border border-white/[0.08]">
          <div>
            <div className="text-[10px] text-zinc-500 uppercase font-semibold">Threat Risk Index</div>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span
                className={`text-2xl font-bold font-mono ${
                  riskScore >= 50 ? 'text-rose-400' : riskScore >= 20 ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                {riskScore}
              </span>
              <span className="text-xs text-zinc-500 font-mono">/ 100</span>
            </div>
          </div>

          <div className="h-8 w-px bg-white/[0.08]" />

          <div className="text-xs space-y-0.5 text-zinc-300">
            <div>
              Blocks: <strong className="text-rose-400 font-mono">{blocks}</strong> / {totalRequests}
            </div>
            <div>
              Cross-Customer Probes: <strong className="text-amber-400 font-mono">{crossCustomerAttempts}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Target Resource Blast Radius */}
      <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08] shadow-xs">
        <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider mb-3">
          Targeted Resource Footprint ({uniqueResources.length} Resources)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {uniqueResources.map((resId) => {
            const evtsForRes = identityEvents.filter((e) => e.resource_id === resId);
            const owner = evtsForRes[0]?.resource_owner || 'Unknown';
            const isForeignOwner = owner !== selectedIdentity;
            const blockedAny = evtsForRes.some((e) => e.final_decision === 'BLOCK');

            return (
              <div
                key={resId}
                className={`p-3 rounded-lg border text-xs flex flex-col justify-between ${
                  isForeignOwner
                    ? 'bg-rose-500/[0.04] border-rose-500/20'
                    : 'bg-black/30 border-white/[0.06]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-teal-300">{resId}</span>
                    {isForeignOwner ? (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase">
                        Foreign Owner
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase">
                        Owned
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1">
                    Owner: <strong className="text-zinc-200">{owner}</strong>
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] text-zinc-400">
                  <span className="font-mono">{evtsForRes.length} attempts</span>
                  <span className={blockedAny ? 'text-rose-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                    {blockedAny ? 'BLOCKED' : 'ALLOWED'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chronological Attack & Access Timeline */}
      <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08] space-y-4 shadow-xs">
        <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">
          Chronological Access & Threat Progression Timeline
        </h3>

        <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-white/[0.08]">
          {identityEvents.map((evt, idx) => {
            const isBlock = evt.final_decision === 'BLOCK';
            const isAlert = evt.final_decision === 'ALERT';

            let dotColor = 'bg-emerald-400';
            if (isBlock) dotColor = 'bg-rose-400';
            if (isAlert) dotColor = 'bg-amber-400';

            return (
              <div key={evt.event_id} className="relative group">
                {/* Timeline node dot */}
                <div
                  className={`absolute -left-[27px] top-1.5 w-2.5 h-2.5 rounded-full ${dotColor}`}
                />

                <div className="p-4 rounded-xl bg-black/40 border border-white/[0.06] space-y-2.5 hover:border-white/20 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-zinc-500">Step #{idx + 1}</span>
                      <span className="text-zinc-700">•</span>
                      <span className="font-mono text-xs text-zinc-300">
                        {formatLocalTimestamp(evt.timestamp)}
                      </span>
                      <span className="text-zinc-700">•</span>
                      <span className="font-mono text-xs font-medium text-zinc-300">{evt.endpoint}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <DecisionBadge decision={evt.final_decision} size="sm" />
                      <ReasonCodeBadge reasonCode={evt.reason_code} />
                    </div>
                  </div>

                  {/* Root Cause & Contextual Evidence Explanation */}
                  <div className="p-3 rounded-lg bg-[#0a0c12] border border-white/[0.06] text-xs">
                    <div className="font-medium text-zinc-200 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-teal-400" />
                      <span>Security Decision Root Cause Analysis:</span>
                    </div>
                    <p className="text-zinc-300 mt-1 leading-relaxed">
                      {evt.reason_code === 'RESOURCE_OWNERSHIP_MISMATCH' &&
                        `Identity '${evt.identity}' attempted to query '${evt.resource_id}' owned by '${evt.resource_owner}'. Mandatory Object-Level Authorization blocked Broken Object Level Access (BOLA/IDOR).`}
                      {evt.reason_code === 'TENANT_BOUNDARY_VIOLATION' &&
                        `Identity '${evt.identity}' attempted cross-tenant traversal to access '${evt.resource_id}'. Cross-tenant boundaries are strictly segregated.`}
                      {evt.reason_code === 'ENUMERATION_PATTERN' &&
                        `Intent Graph analysis detected rapid resource enumeration: multiple distinct account numbers accessed in rapid sequence.`}
                      {evt.reason_code === 'REPEATED_AUTH_FAILURES' &&
                        `Identity accumulated multiple consecutive authorization rejections, triggering escalated behavioural block.`}
                      {evt.reason_code === 'AUTHORIZED_REQUEST' &&
                        `Request authorized: authenticated identity '${evt.identity}' legitimately owns '${evt.resource_id}' and no policy anomalies were detected.`}
                      {evt.reason_code === 'FUNCTION_PERMISSION_DENIED' &&
                        `Function-level access control rejected request: role '${evt.role}' is not authorized to invoke this administrative operation.`}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
          {identityEvents.length === 0 && (
            <div className="py-8 text-center text-zinc-500 text-xs">
              No events found for identity '{selectedIdentity}'.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
