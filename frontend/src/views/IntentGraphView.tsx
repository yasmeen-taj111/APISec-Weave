import React, { useState, useEffect } from 'react';
import {
  Network,
  Shield,
  User,
  Database,
  ArrowRight,
  AlertTriangle,
  RefreshCw,
  Lock,
  Layers,
  ChevronRight,
  Building
} from 'lucide-react';
import { IntentGraphData, GraphNode, GraphEdge } from '../types';
import { api } from '../api/client';
import { DecisionBadge } from '../components/DecisionBadge';

export const IntentGraphView: React.FC = () => {
  const [graphData, setGraphData] = useState<IntentGraphData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  const fetchGraph = async () => {
    setLoading(true);
    try {
      const data = await api.getIntentGraph();
      setGraphData(data);
      if (!selectedNode && data.nodes.length > 0) {
        // default select high risk identity or first identity
        const highRisk = data.nodes.find((n) => n.type === 'identity' && (n.risk_score || 0) > 0);
        setSelectedNode(highRisk || data.nodes.find((n) => n.type === 'identity') || data.nodes[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGraph();
  }, []);

  const identityNodes = graphData?.nodes.filter((n) => n.type === 'identity') || [];
  const resourceNodes = graphData?.nodes.filter((n) => n.type === 'resource') || [];
  const tenantNodes = graphData?.nodes.filter((n) => n.type === 'tenant') || [];

  // Edges related to selected node
  const activeEdges = graphData?.edges.filter(
    (e) => selectedNode && (e.source === selectedNode.id || e.target === selectedNode.id)
  ) || [];

  return (
    <div className="space-y-6">
      {/* Intent Graph Banner */}
      <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-zinc-500 uppercase font-semibold">Access Topology</span>
            <span className="text-xs text-zinc-500 font-mono">• Derived from Persistent Audit Store</span>
          </div>
          <h2 className="text-lg font-bold text-zinc-100 mt-1">Intent Graph (Identity-to-Resource Topology)</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Interpretable graph representation of observed identity-resource interactions, ownership boundaries, and BOLA denials.
          </p>
        </div>

        <button
          onClick={fetchGraph}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-zinc-800 hover:bg-zinc-700 active:scale-[0.99] border border-white/10 rounded-md transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-teal-400' : ''}`} />
          <span>Refresh Topology</span>
        </button>
      </div>

      {/* Main Aligned Topology Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Column 1: Identities List */}
        <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] space-y-3 shadow-xs">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
            <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-teal-400" />
              <span>Identities ({identityNodes.length})</span>
            </h3>
            <span className="text-[10px] text-zinc-500 font-mono">Select to inspect</span>
          </div>

          <div className="space-y-2">
            {identityNodes.map((node) => {
              const isSelected = selectedNode?.id === node.id;
              const risk = node.risk_score || 0;
              return (
                <div
                  key={node.id}
                  onClick={() => setSelectedNode(node)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-teal-500/[0.06] border-teal-500/40 shadow-xs ring-1 ring-teal-500/30'
                      : 'bg-black/30 border-white/[0.06] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-zinc-200">{node.label}</span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded font-bold ${
                        risk >= 50
                          ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                          : risk > 0
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-white/[0.04] text-zinc-400'
                      }`}
                    >
                      Risk: {risk}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1 flex items-center gap-2">
                    <span>Tenant: <strong className="text-zinc-300 font-mono">{node.tenant_id}</strong></span>
                    <span>•</span>
                    <span>Role: <strong className="text-zinc-300 font-mono">{node.role}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Column 2: Active Relationships & Access Outcome Edges */}
        <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] space-y-3 shadow-xs">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
            <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
              <Network className="w-3.5 h-3.5 text-zinc-400" />
              <span>Active Relationship Edges</span>
            </h3>
            <span className="text-[10px] text-zinc-500 font-mono">{activeEdges.length} connected</span>
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {activeEdges.map((edge) => {
              const isBlock = edge.outcome === 'BLOCK';
              const isAlert = edge.outcome === 'ALERT';
              const isOwns = edge.relation === 'OWNS';

              let borderStyle = 'border-white/[0.06] bg-black/30';
              if (isBlock) borderStyle = 'border-rose-500/30 bg-rose-500/[0.04] shadow-xs';
              if (isAlert) borderStyle = 'border-amber-500/30 bg-amber-500/[0.04]';
              if (isOwns) borderStyle = 'border-teal-500/30 bg-teal-500/[0.04]';

              return (
                <div key={edge.id} className={`p-3 rounded-lg border text-xs space-y-1.5 ${borderStyle}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-zinc-500 uppercase font-semibold">
                      {edge.relation || (isBlock ? 'DENIED ACCESS' : 'AUTHORIZED ACCESS')}
                    </span>
                    {edge.outcome && edge.type === 'access' && (
                      <DecisionBadge decision={edge.outcome} size="sm" />
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-zinc-200 font-mono text-[11px]">
                    <span className="font-semibold text-teal-300">{edge.source.replace(/^(user:|res:|tenant:)/, '')}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-600" />
                    <span className="font-semibold text-zinc-300">{edge.target.replace(/^(user:|res:|tenant:)/, '')}</span>
                  </div>

                  {edge.is_cross_customer && (
                    <div className="text-[10px] text-rose-400 font-medium">
                      ⚠️ Cross-Customer Access Violation (BOLA Attempt Blocked)
                    </div>
                  )}

                  {edge.is_cross_tenant && (
                    <div className="text-[10px] text-purple-400 font-medium">
                      🛑 Cross-Tenant Boundary Violation Blocked
                    </div>
                  )}

                  {edge.count && (
                    <div className="text-[10px] text-zinc-400 pt-1 border-t border-white/[0.06] flex justify-between font-mono">
                      <span>Occurrences: {edge.count}</span>
                      <span>{edge.reason_codes?.join(', ')}</span>
                    </div>
                  )}
                </div>
              );
            })}
            {activeEdges.length === 0 && (
              <div className="py-12 text-center text-zinc-500 text-xs">
                Select an identity or resource to inspect access edges.
              </div>
            )}
          </div>
        </div>

        {/* Column 3: Resources & Tenant Boundaries */}
        <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] space-y-3 shadow-xs">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
            <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-teal-400" />
              <span>Resources & Boundaries ({resourceNodes.length})</span>
            </h3>
            <span className="text-[10px] text-zinc-500 font-mono">Accounts</span>
          </div>

          <div className="space-y-2">
            {resourceNodes.map((node) => {
              const isSelected = selectedNode?.id === node.id;
              return (
                <div
                  key={node.id}
                  onClick={() => setSelectedNode(node)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-teal-500/[0.06] border-teal-500/40 shadow-xs ring-1 ring-teal-500/30'
                      : 'bg-black/30 border-white/[0.06] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs font-mono text-teal-300">{node.label}</span>
                    <span className="text-[10px] font-mono text-zinc-400 bg-white/[0.06] px-1.5 py-0.5 rounded">
                      {node.tenant_id}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1">
                    Legitimate Owner: <strong className="text-zinc-200">{node.owner}</strong>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
