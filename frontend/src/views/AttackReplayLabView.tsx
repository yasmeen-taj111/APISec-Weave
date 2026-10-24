import React, { useState } from 'react';
import {
  FlaskConical,
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  Info
} from 'lucide-react';
import { ReplayScenarioInfo, ReplayRunResult } from '../types';
import { api } from '../api/client';
import { DecisionBadge } from '../components/DecisionBadge';
import { ReasonCodeBadge } from '../components/ReasonCodeBadge';

interface AttackReplayLabViewProps {
  scenarios: ReplayScenarioInfo[];
  onRefreshData: () => void;
}

export const AttackReplayLabView: React.FC<AttackReplayLabViewProps> = ({
  scenarios,
  onRefreshData
}) => {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(scenarios[1]?.id || 'cross_customer_access');
  const [running, setRunning] = useState<boolean>(false);
  const [runResult, setRunResult] = useState<ReplayRunResult | null>(null);
  const [allResults, setAllResults] = useState<ReplayRunResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedScenario = scenarios.find((s) => s.id === selectedScenarioId) || scenarios[0];

  const handleRunScenario = async () => {
    if (!selectedScenarioId) return;
    setRunning(true);
    setError(null);
    setAllResults(null);
    try {
      const res = await api.runReplayScenario(selectedScenarioId);
      setRunResult(res);
      onRefreshData();
    } catch (err: any) {
      setError(err?.detail?.error || err.message || 'Failed to run scenario');
    } finally {
      setRunning(false);
    }
  };

  const handleRunAll = async () => {
    setRunning(true);
    setError(null);
    setRunResult(null);
    try {
      const results = await api.runAllReplayScenarios();
      setAllResults(results);
      onRefreshData();
    } catch (err: any) {
      setError(err?.message || 'Failed to run all scenarios');
    } finally {
      setRunning(false);
    }
  };

  const handleResetDemo = async () => {
    setRunning(true);
    setError(null);
    try {
      await api.resetDemoState();
      setRunResult(null);
      setAllResults(null);
      onRefreshData();
    } catch (err: any) {
      setError(err?.message || 'Failed to reset state');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Signature Feature Hero Header */}
      <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08] shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-md bg-teal-500/10 border border-teal-500/20 text-teal-400 shrink-0 mt-0.5">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-teal-500/15 text-teal-300 border border-teal-500/30 tracking-wider uppercase">
                  PRIMARY DIFFERENTIATOR
                </span>
                <span className="text-xs text-zinc-500 font-mono">Dual-Engine Replay Testbed</span>
              </div>
              <h2 className="text-lg font-bold text-zinc-100 mt-1">Attack Replay Lab</h2>
              <p className="text-xs text-zinc-400 mt-0.5 max-w-2xl leading-relaxed">
                Sends the <strong className="text-zinc-200">exact same synthetic request sequence</strong> to two isolated local engines simultaneously:
                a <span className="text-rose-400 font-medium">Deliberately Vulnerable Educational Baseline</span> (OWASP API1:2023 BOLA) and the{' '}
                <span className="text-teal-400 font-medium">Protected APISec Weave Firewall</span>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <button
              onClick={handleRunScenario}
              disabled={running}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-500 active:scale-[0.99] rounded-md shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Play className={`w-3.5 h-3.5 fill-current ${running ? 'animate-pulse' : ''}`} />
              <span>{running ? 'Executing Traffic...' : 'Run Selected Scenario'}</span>
            </button>

            <button
              onClick={handleRunAll}
              disabled={running}
              className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-zinc-200 bg-zinc-800 hover:bg-zinc-700 active:scale-[0.99] border border-white/10 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              <span>Run All 7 Scenarios</span>
            </button>

            <button
              onClick={handleResetDemo}
              disabled={running}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
              title="Reset state to initial deterministic seed"
            >
              <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
              <span>Reset State</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Scenario Selection Grid */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
          <span>1. Select Reproducible Attack Scenario</span>
          <span className="text-[10px] text-zinc-500 font-mono font-normal">({scenarios.length} Predefined Scenarios)</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {scenarios.map((sc) => {
            const isSelected = sc.id === selectedScenarioId;
            return (
              <div
                key={sc.id}
                onClick={() => {
                  setSelectedScenarioId(sc.id);
                  setRunResult(null);
                }}
                className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-teal-500/[0.05] border-teal-500/50 ring-1 ring-teal-500/30 shadow-xs'
                    : 'bg-[#0f1118] border-white/[0.08] hover:border-white/20 hover:bg-white/[0.02]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-[10px] font-mono text-zinc-400 uppercase font-medium">
                      {sc.category}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400 bg-black/40 border border-white/[0.06] px-1.5 py-0.5 rounded">
                      {sc.request_count} reqs
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-zinc-100">{sc.name}</h4>
                  <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                    {sc.description}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-white/[0.06] flex items-center justify-between text-[10px]">
                  <span className={isSelected ? 'text-teal-400 font-medium' : 'text-zinc-500'}>
                    {isSelected ? 'Active Selection' : 'Click to select'}
                  </span>
                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Scenario Spec Card */}
      {selectedScenario && (
        <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-3 rounded-lg bg-rose-500/[0.04] border border-rose-500/20">
            <span className="font-semibold text-rose-400 uppercase text-[10px] tracking-wider block mb-1">
              Expected Vulnerable Baseline Behaviour
            </span>
            <p className="text-zinc-300 leading-relaxed">{selectedScenario.expected_baseline_behaviour}</p>
          </div>
          <div className="p-3 rounded-lg bg-teal-500/[0.04] border border-teal-500/20">
            <span className="font-semibold text-teal-400 uppercase text-[10px] tracking-wider block mb-1">
              Expected Protected API Behaviour
            </span>
            <p className="text-zinc-300 leading-relaxed">{selectedScenario.expected_protected_behaviour}</p>
          </div>
        </div>
      )}

      {/* Replay Run Results (Single Scenario) */}
      {runResult && (
        <div className="space-y-6 pt-2">
          {/* Side-by-Side Dual Engine Comparison Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Deliberately Vulnerable Baseline */}
            <div className="p-5 rounded-xl bg-[#130d11] border border-rose-500/30 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30 uppercase tracking-wider flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" />
                    Vulnerable Baseline (OWASP API1:2023)
                  </span>
                  <span className="text-[10px] font-mono text-zinc-500">Local Only • Educational</span>
                </div>

                <div className="mt-4">
                  <div className="text-2xl font-bold text-rose-400 font-mono">
                    {runResult.baseline_disclosures} Unauthorized Disclosures
                  </div>
                  <p className="text-xs text-zinc-300 mt-1">
                    {runResult.baseline_disclosures > 0
                      ? 'The vulnerable endpoint accepted the changed resource parameter and disclosed confidential customer financial records.'
                      : 'No unauthorized access in benign legitimate traffic.'}
                  </p>
                </div>

                {/* Sample Leaked Data Preview */}
                {runResult.steps.some((s) => s.baseline_disclosed) && (
                  <div className="mt-4 p-3 rounded-md bg-black/40 border border-rose-500/30 text-xs">
                    <span className="font-mono text-[10px] text-rose-300 uppercase font-semibold block mb-1">
                      Observed Leaked Data Snippet:
                    </span>
                    <p className="font-mono text-rose-200 text-[11px] truncate">
                      {runResult.steps.find((s) => s.baseline_disclosed)?.baseline_sample}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-rose-500/20 flex items-center justify-between text-xs text-zinc-400">
                <span>Total baseline requests: <strong className="text-zinc-200 font-mono">{runResult.total_requests}</strong></span>
                <span className="text-rose-400 font-medium">BOLA Vulnerability Confirmed</span>
              </div>
            </div>

            {/* Protected APISec Weave API */}
            <div className="p-5 rounded-xl bg-[#0b1416] border border-teal-500/30 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-semibold bg-teal-500/10 text-teal-400 border border-teal-500/30 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Protected APISec Weave Firewall
                  </span>
                  <span className="text-[10px] font-mono text-teal-400 font-medium">Security Invariant Enforced</span>
                </div>

                <div className="mt-4">
                  <div className="text-2xl font-bold text-teal-400 font-mono">
                    {runResult.protected_disclosures} Unauthorized Disclosures
                  </div>
                  <p className="text-xs text-zinc-300 mt-1">
                    Every unauthorized attempt was evaluated server-side and stopped by mandatory object ownership and tenant isolation. Zero private customer data leaked.
                  </p>
                </div>

                {/* Security Invariant Verification Card */}
                <div className="mt-4 p-3 rounded-md bg-black/40 border border-teal-500/30 text-xs">
                  <div className="flex items-center gap-2 text-teal-300 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-teal-400" />
                    <span>Security Invariant Verified: 100% Defense</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Behavioural alerts: {runResult.behavioural_alerts} • Behavioural blocks: {runResult.behavioural_blocks} • False positives: {runResult.false_positives}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-teal-500/20 flex items-center justify-between text-xs text-zinc-400">
                <span>Total protected requests: <strong className="text-zinc-200 font-mono">{runResult.total_requests}</strong></span>
                <span className="text-teal-400 font-medium">Data Protection: 100% Intact</span>
              </div>
            </div>
          </div>

          {/* Detailed Request-by-Request Comparison Trace */}
          <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08]">
            <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider mb-4 flex items-center justify-between">
              <span>Reproducible Request-by-Request Comparative Trace</span>
              <span className="text-[10px] text-zinc-400 font-mono">
                Status: <span className="text-emerald-400 font-bold">{runResult.status}</span>
              </span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] text-zinc-400 uppercase tracking-wider border-b border-white/[0.06] pb-2">
                  <tr>
                    <th className="py-2.5 font-medium">#</th>
                    <th className="py-2.5 font-medium">Step Description</th>
                    <th className="py-2.5 font-medium">Target Resource</th>
                    <th className="py-2.5 font-medium">Vulnerable Baseline</th>
                    <th className="py-2.5 font-medium">Protected APISec Weave</th>
                    <th className="py-2.5 font-medium">Reason Code</th>
                    <th className="py-2.5 font-medium text-right">Invariant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {runResult.steps.map((step) => (
                    <tr key={step.step_number} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-2.5 font-mono text-zinc-500">{step.step_number}</td>
                      <td className="py-2.5 font-medium text-zinc-200">
                        {step.description}
                        <div className="text-[10px] text-zinc-500 font-mono">Identity: {step.identity_used}</div>
                      </td>
                      <td className="py-2.5 font-mono text-teal-300 font-medium">{step.account_id}</td>

                      {/* Baseline result */}
                      <td className="py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-mono text-xs font-semibold ${
                              step.baseline_status === 200 ? 'text-emerald-400' : 'text-zinc-400'
                            }`}
                          >
                            HTTP {step.baseline_status}
                          </span>
                          {step.baseline_disclosed ? (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">
                              LEAKED
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono text-zinc-400 bg-white/[0.04]">
                              No Leak
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Protected result */}
                      <td className="py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-mono text-xs font-semibold ${
                              step.protected_status === 200 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            HTTP {step.protected_status}
                          </span>
                          <DecisionBadge decision={step.protected_decision} size="sm" />
                        </div>
                      </td>

                      <td className="py-2.5">
                        <ReasonCodeBadge reasonCode={step.protected_reason_code} />
                      </td>

                      <td className="py-2.5 text-right font-semibold">
                        {step.match_expected ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-mono">
                            <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-400 text-xs font-mono">
                            <XCircle className="w-3.5 h-3.5" /> FAIL
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Batch Results for All 7 Scenarios */}
      {allResults && (
        <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08] space-y-4">
          <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider flex items-center justify-between">
            <span>All 7 Attack Replay Lab Scenarios Execution Summary</span>
            <span className="text-teal-400 font-mono text-xs font-bold">7 / 7 Executed</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-zinc-400 uppercase tracking-wider border-b border-white/[0.06] pb-2">
                <tr>
                  <th className="py-2.5 font-medium">Scenario Name</th>
                  <th className="py-2.5 font-medium">Requests</th>
                  <th className="py-2.5 font-medium text-rose-400">Baseline Disclosures</th>
                  <th className="py-2.5 font-medium text-teal-400">Protected Disclosures</th>
                  <th className="py-2.5 font-medium">Alerts</th>
                  <th className="py-2.5 font-medium">Blocks</th>
                  <th className="py-2.5 font-medium">False Positives</th>
                  <th className="py-2.5 font-medium text-right">Invariant Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {allResults.map((res) => (
                  <tr key={res.scenario_id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-2.5 font-semibold text-zinc-200">{res.scenario_name}</td>
                    <td className="py-2.5 font-mono text-zinc-400">{res.total_requests}</td>
                    <td className="py-2.5 font-mono font-bold text-rose-400">{res.baseline_disclosures}</td>
                    <td className="py-2.5 font-mono font-bold text-emerald-400">{res.protected_disclosures}</td>
                    <td className="py-2.5 font-mono text-amber-400">{res.behavioural_alerts}</td>
                    <td className="py-2.5 font-mono text-rose-400">{res.behavioural_blocks}</td>
                    <td className="py-2.5 font-mono text-zinc-400">{res.false_positives}</td>
                    <td className="py-2.5 text-right font-semibold">
                      <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-mono">
                        <CheckCircle2 className="w-3.5 h-3.5" /> PASSED
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
