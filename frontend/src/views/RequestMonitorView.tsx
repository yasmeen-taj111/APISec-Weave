import React, { useState } from 'react';
import { Search, Filter, RefreshCw, X, Shield, Clock, Database, ChevronRight, User, Globe } from 'lucide-react';
import { AuditEvent } from '../types';
import { DecisionBadge } from '../components/DecisionBadge';
import { ReasonCodeBadge } from '../components/ReasonCodeBadge';
import { formatLocalTimestamp, formatLocalDateTime } from '../utils/date';

interface RequestMonitorViewProps {
  events: AuditEvent[];
  onRefresh: () => void;
  onSelectEventForInvestigation: (event: AuditEvent) => void;
}

export const RequestMonitorView: React.FC<RequestMonitorViewProps> = ({
  events,
  onRefresh,
  onSelectEventForInvestigation
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [decisionFilter, setDecisionFilter] = useState<string>('ALL');
  const [reasonFilter, setReasonFilter] = useState<string>('ALL');
  const [identityFilter, setIdentityFilter] = useState<string>('ALL');
  const [selectedEvent, setSelectedEvent] = useState<AuditEvent | null>(null);

  const uniqueIdentities = Array.from(new Set(events.map((e) => e.identity))).filter(Boolean);
  const uniqueReasons = Array.from(new Set(events.map((e) => e.reason_code))).filter(Boolean);

  const filteredEvents = events.filter((e) => {
    if (decisionFilter !== 'ALL' && e.final_decision !== decisionFilter) return false;
    if (reasonFilter !== 'ALL' && e.reason_code !== reasonFilter) return false;
    if (identityFilter !== 'ALL' && e.identity !== identityFilter) return false;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchIdentity = e.identity.toLowerCase().includes(term);
      const matchEndpoint = e.endpoint.toLowerCase().includes(term);
      const matchResource = e.resource_id ? e.resource_id.toLowerCase().includes(term) : false;
      const matchReason = e.reason_code.toLowerCase().includes(term);
      if (!matchIdentity && !matchEndpoint && !matchResource && !matchReason) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Search and Filters Bar */}
      <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by identity, endpoint, resource ID (e.g. ACC-2001), or reason code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-[#0a0c12] border border-white/[0.08] rounded-md text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Decision */}
          <select
            value={decisionFilter}
            onChange={(e) => setDecisionFilter(e.target.value)}
            className="bg-[#0a0c12] text-xs text-zinc-300 border border-white/[0.08] rounded-md px-2.5 py-2 focus:outline-none focus:border-zinc-500 cursor-pointer"
          >
            <option value="ALL">All Decisions</option>
            <option value="ALLOW">ALLOW</option>
            <option value="ALERT">ALERT</option>
            <option value="BLOCK">BLOCK</option>
          </select>

          {/* Identity */}
          <select
            value={identityFilter}
            onChange={(e) => setIdentityFilter(e.target.value)}
            className="bg-[#0a0c12] text-xs text-zinc-300 border border-white/[0.08] rounded-md px-2.5 py-2 focus:outline-none focus:border-zinc-500 cursor-pointer"
          >
            <option value="ALL">All Identities</option>
            {uniqueIdentities.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>

          {/* Reason Code */}
          <select
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value)}
            className="bg-[#0a0c12] text-xs text-zinc-300 border border-white/[0.08] rounded-md px-2.5 py-2 focus:outline-none focus:border-zinc-500 cursor-pointer"
          >
            <option value="ALL">All Reasons</option>
            {uniqueReasons.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          {/* Refresh button */}
          <button
            onClick={onRefresh}
            className="p-2 text-zinc-400 hover:text-zinc-200 bg-[#0a0c12] border border-white/[0.08] rounded-md hover:border-white/20 transition-colors cursor-pointer"
            title="Refresh Audit History"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="rounded-xl bg-[#0f1118] border border-white/[0.08] overflow-hidden shadow-xs">
        <div className="p-3.5 border-b border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
          <span>
            Showing <strong className="text-zinc-200 font-mono">{filteredEvents.length}</strong> of{' '}
            <strong className="text-zinc-200 font-mono">{events.length}</strong> events
          </span>
          <span className="font-mono text-[11px] text-zinc-500">Persistent SQLite Store</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] text-zinc-400 uppercase tracking-wider bg-[#0c0e14] border-b border-white/[0.06]">
              <tr>
                <th className="py-2.5 px-3 font-medium">Timestamp</th>
                <th className="py-2.5 px-3 font-medium">Identity & Tenant</th>
                <th className="py-2.5 px-3 font-medium">Method / Endpoint</th>
                <th className="py-2.5 px-3 font-medium">Target Resource</th>
                <th className="py-2.5 px-3 font-medium">Decision</th>
                <th className="py-2.5 px-3 font-medium">Reason Code</th>
                <th className="py-2.5 px-3 font-medium">Pipeline Stage</th>
                <th className="py-2.5 px-3 font-medium text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {filteredEvents.map((evt) => {
                const isMandatoryDenial =
                  evt.final_decision === 'BLOCK' &&
                  ['RESOURCE_OWNERSHIP_MISMATCH', 'TENANT_BOUNDARY_VIOLATION', 'FUNCTION_PERMISSION_DENIED', 'UNAUTHENTICATED'].includes(
                    evt.reason_code
                  );

                return (
                  <tr
                    key={evt.event_id}
                    onClick={() => setSelectedEvent(evt)}
                    className="hover:bg-white/[0.02] cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-3 font-mono text-[11px] text-zinc-300 whitespace-nowrap">
                      {formatLocalTimestamp(evt.timestamp)}
                    </td>
                    <td className="py-3 px-3 font-medium text-zinc-200">
                      <div>{evt.identity}</div>
                      <div className="text-[10px] font-mono text-zinc-500">
                        {evt.tenant_id || 'no-tenant'} • {evt.role || 'no-role'}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <span className="text-[10px] px-1 rounded bg-white/[0.06] text-zinc-300 font-semibold">
                          {evt.method}
                        </span>
                        <span className="text-zinc-300 truncate max-w-[200px]" title={evt.endpoint}>
                          {evt.endpoint}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs">
                      {evt.resource_id ? (
                        <div>
                          <span className="font-semibold text-teal-300">{evt.resource_id}</span>
                          {evt.resource_owner && (
                            <span className="text-[10px] text-zinc-500 block">
                              Owner: {evt.resource_owner}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-zinc-600">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <DecisionBadge decision={evt.final_decision} size="sm" />
                    </td>
                    <td className="py-3 px-3">
                      <ReasonCodeBadge reasonCode={evt.reason_code} />
                    </td>
                    <td className="py-3 px-3">
                      {isMandatoryDenial ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
                          Mandatory Denial
                        </span>
                      ) : evt.final_decision === 'ALERT' ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          Behavioural Alert
                        </span>
                      ) : evt.final_decision === 'BLOCK' ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
                          Behavioural Block
                        </span>
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          Policy Verified
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEvent(evt);
                        }}
                        className="text-zinc-400 hover:text-zinc-200 p-1 cursor-pointer transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredEvents.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-zinc-500 text-xs">
                    No matching audit events found. Adjust filters or execute traffic to view requests.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Event Detail Modal / Drawer */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0f1118] border border-white/[0.1] rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <div>
                <span className="text-[10px] font-mono text-zinc-500 uppercase font-semibold">
                  Audit Event Inspector
                </span>
                <h3 className="text-sm font-bold text-zinc-100 font-mono mt-0.5">
                  {selectedEvent.event_id}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <DecisionBadge decision={selectedEvent.final_decision} />
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="p-1 rounded-md text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Grid Attributes */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-md bg-black/40 border border-white/[0.06]">
                <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">Timestamp</span>
                <span className="font-mono text-zinc-200">{formatLocalDateTime(selectedEvent.timestamp)}</span>
              </div>

              <div className="p-3 rounded-md bg-black/40 border border-white/[0.06]">
                <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">Reason Code</span>
                <ReasonCodeBadge reasonCode={selectedEvent.reason_code} />
              </div>

              <div className="p-3 rounded-md bg-black/40 border border-white/[0.06]">
                <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">Identity & Role</span>
                <span className="font-medium text-zinc-200">{selectedEvent.identity}</span>
                <span className="text-[11px] text-zinc-400 font-mono ml-2">({selectedEvent.role || 'no-role'})</span>
              </div>

              <div className="p-3 rounded-md bg-black/40 border border-white/[0.06]">
                <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">Tenant Context</span>
                <span className="font-mono text-zinc-200">{selectedEvent.tenant_id || 'Global'}</span>
              </div>

              <div className="p-3 rounded-md bg-black/40 border border-white/[0.06]">
                <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">Endpoint</span>
                <span className="font-mono text-zinc-200">{selectedEvent.method} {selectedEvent.endpoint}</span>
              </div>

              <div className="p-3 rounded-md bg-black/40 border border-white/[0.06]">
                <span className="text-[10px] font-mono text-zinc-500 uppercase block mb-1">Target Resource</span>
                <span className="font-mono text-teal-300">{selectedEvent.resource_id || 'N/A'}</span>
                {selectedEvent.resource_owner && (
                  <span className="text-[10px] text-zinc-500 ml-1.5 font-mono">
                    (Owner: {selectedEvent.resource_owner})
                  </span>
                )}
              </div>
            </div>

            {/* Pipeline Stage Evaluation Details */}
            <div className="p-3.5 rounded-md bg-black/40 border border-white/[0.06] space-y-2 text-xs">
              <span className="text-[10px] font-mono text-zinc-400 uppercase font-semibold block">
                Security Pipeline Evaluation Log
              </span>
              <div className="grid grid-cols-3 gap-2 text-[11px] font-mono">
                <div>
                  <span className="text-zinc-500 block">Auth:</span>
                  <span className={selectedEvent.auth_result === 'AUTHENTICATED' ? 'text-emerald-400' : 'text-rose-400'}>
                    {selectedEvent.auth_result}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Function Auth:</span>
                  <span className={selectedEvent.func_auth_result === 'AUTHORIZED' ? 'text-emerald-400' : 'text-rose-400'}>
                    {selectedEvent.func_auth_result}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block">Object Auth:</span>
                  <span className={selectedEvent.obj_auth_result === 'AUTHORIZED' ? 'text-emerald-400' : 'text-rose-400'}>
                    {selectedEvent.obj_auth_result}
                  </span>
                </div>
              </div>
            </div>

            {/* Behavioural Signals Snippet */}
            {selectedEvent.behavioural_signals && Object.keys(selectedEvent.behavioural_signals).length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-zinc-400 uppercase font-semibold">
                  Observed Behavioural Signals:
                </span>
                <div className="bg-[#0a0c12] p-2.5 rounded-md border border-white/[0.06] font-mono text-[11px] text-zinc-300 max-h-36 overflow-y-auto">
                  <pre>{JSON.stringify(selectedEvent.behavioural_signals, null, 2)}</pre>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between">
              <button
                onClick={() => {
                  onSelectEventForInvestigation(selectedEvent);
                  setSelectedEvent(null);
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-500 rounded-md transition-colors cursor-pointer"
              >
                Open in Threat Investigation
              </button>
              <button
                onClick={() => setSelectedEvent(null)}
                className="px-3.5 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 bg-white/[0.04] hover:bg-white/[0.08] rounded-md transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
