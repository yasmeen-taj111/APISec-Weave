import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Shield,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Info,
  Layers
} from 'lucide-react';
import { PolicyConfig, User } from '../types';
import { api } from '../api/client';

interface PolicyConfigViewProps {
  policy: PolicyConfig | null;
  currentUser: User | null;
  onPolicyUpdated: (updated: PolicyConfig) => void;
}

export const PolicyConfigView: React.FC<PolicyConfigViewProps> = ({
  policy,
  currentUser,
  onPolicyUpdated
}) => {
  const [formData, setFormData] = useState<Partial<PolicyConfig>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (policy) {
      setFormData({
        mode: policy.mode,
        enumeration_threshold: policy.enumeration_threshold,
        enumeration_window_seconds: policy.enumeration_window_seconds,
        harvesting_threshold: policy.harvesting_threshold,
        harvesting_window_seconds: policy.harvesting_window_seconds,
        repeated_failures_threshold: policy.repeated_failures_threshold,
        repeated_failures_window_seconds: policy.repeated_failures_window_seconds,
        burst_threshold: policy.burst_threshold,
        burst_window_seconds: policy.burst_window_seconds
      });
    }
  }, [policy]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const token = currentUser?.demo_token || 'demo-token-admin';
      const updated = await api.updatePolicy(formData, token);
      onPolicyUpdated(updated);
      setMessage({ type: 'success', text: 'Firewall policy rules and thresholds updated successfully.' });
    } catch (err: any) {
      const errDetail = err?.detail?.error || err?.message || 'Failed to update policy configuration';
      setMessage({ type: 'error', text: errDetail });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const reset = await api.resetPolicy();
      onPolicyUpdated(reset);
      setMessage({ type: 'success', text: 'Policy configuration reset to secure defaults.' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to reset policy defaults' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-zinc-500 uppercase font-semibold">Firewall Administration</span>
          </div>
          <h2 className="text-lg font-bold text-zinc-100 mt-1">Policy & Threshold Configuration</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Configure behavioural enforcement modes, detection windows, and sensitivity thresholds.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          disabled={saving}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-zinc-800 hover:bg-zinc-700 active:scale-[0.99] border border-white/10 rounded-md transition-colors cursor-pointer disabled:opacity-50"
        >
          <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
          <span>Reset Defaults</span>
        </button>
      </div>

      {/* Non-Negotiable Invariant Callout */}
      <div className="p-4 rounded-xl bg-[#0f1118] border border-teal-500/30 text-xs space-y-1.5 shadow-xs">
        <div className="flex items-center gap-2 font-semibold text-teal-300">
          <Lock className="w-4 h-4 text-teal-400" />
          <span className="text-[11px] font-mono tracking-wider uppercase">NON-NEGOTIABLE ARCHITECTURAL INVARIANT</span>
        </div>
        <p className="text-zinc-300 leading-relaxed">
          Mandatory authentication, object ownership (BOLA), and cross-tenant boundary verification are{' '}
          <strong className="text-white">strictly enforced in every policy mode</strong>, including monitor-only mode.
          No policy threshold change can ever allow an unauthorized user to access another customer's account.
        </p>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-center gap-2 ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Configuration Form */}
      <form onSubmit={handleSave} className="space-y-5">
        {/* Policy Mode Selector */}
        <div className="p-5 rounded-xl bg-[#0f1118] border border-white/[0.08] space-y-3 shadow-xs">
          <label className="text-xs font-semibold text-zinc-200 uppercase tracking-wider block">
            Behavioural Firewall Operating Mode
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              onClick={() => setFormData({ ...formData, mode: 'enforcement' })}
              className={`p-4 rounded-lg border cursor-pointer transition-all ${
                formData.mode === 'enforcement'
                  ? 'bg-teal-500/[0.06] border-teal-500/40 ring-1 ring-teal-500/30'
                  : 'bg-black/30 border-white/[0.06] hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-zinc-100">Enforcement Mode (Recommended)</span>
                <input
                  type="radio"
                  name="mode"
                  checked={formData.mode === 'enforcement'}
                  onChange={() => setFormData({ ...formData, mode: 'enforcement' })}
                  className="accent-teal-500 cursor-pointer"
                />
              </div>
              <p className="text-[11px] text-zinc-400 mt-1.5 leading-relaxed">
                Blocks requests that violate behavioural thresholds (e.g. rapid enumeration, repeated failures, anomalous bursts) with HTTP 403 Forbidden.
              </p>
            </div>

            <div
              onClick={() => setFormData({ ...formData, mode: 'monitor_only' })}
              className={`p-4 rounded-lg border cursor-pointer transition-all ${
                formData.mode === 'monitor_only'
                  ? 'bg-amber-500/[0.06] border-amber-500/40 ring-1 ring-amber-500/30'
                  : 'bg-black/30 border-white/[0.06] hover:border-white/20'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-zinc-100">Monitor-Only Mode</span>
                <input
                  type="radio"
                  name="mode"
                  checked={formData.mode === 'monitor_only'}
                  onChange={() => setFormData({ ...formData, mode: 'monitor_only' })}
                  className="accent-amber-500 cursor-pointer"
                />
              </div>
              <p className="text-[11px] text-zinc-400 mt-1.5 leading-relaxed">
                Passes authorized traffic while recording ALERT events for behavioural anomalies in audit store and response headers. Mandatory denials still blocked.
              </p>
            </div>
          </div>
        </div>

        {/* Thresholds Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Rapid Enumeration */}
          <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] space-y-3 shadow-xs">
            <div>
              <span className="text-xs font-semibold text-zinc-200 uppercase tracking-wider block">
                Rapid Resource Enumeration
              </span>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Detects automated bots scanning consecutive account IDs.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] text-zinc-400 font-medium block mb-1">Threshold (Resources)</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.enumeration_threshold || 4}
                  onChange={(e) => setFormData({ ...formData, enumeration_threshold: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-1.5 bg-[#0a0c12] border border-white/[0.08] rounded-md text-zinc-200 font-mono text-xs focus:outline-none focus:border-zinc-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-400 font-medium block mb-1">Window (Seconds)</label>
                <input
                  type="number"
                  min="5"
                  max="3600"
                  value={formData.enumeration_window_seconds || 60}
                  onChange={(e) => setFormData({ ...formData, enumeration_window_seconds: parseInt(e.target.value) || 5 })}
                  className="w-full px-3 py-1.5 bg-[#0a0c12] border border-white/[0.08] rounded-md text-zinc-200 font-mono text-xs focus:outline-none focus:border-zinc-500"
                />
              </div>
            </div>
          </div>

          {/* Low and Slow Harvesting */}
          <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] space-y-3 shadow-xs">
            <div>
              <span className="text-xs font-semibold text-zinc-200 uppercase tracking-wider block">
                Low-and-Slow Harvesting
              </span>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Detects distributed probing over extended time horizons.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] text-zinc-400 font-medium block mb-1">Threshold (Resources)</label>
                <input
                  type="number"
                  min="1"
                  max="500"
                  value={formData.harvesting_threshold || 6}
                  onChange={(e) => setFormData({ ...formData, harvesting_threshold: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-1.5 bg-[#0a0c12] border border-white/[0.08] rounded-md text-zinc-200 font-mono text-xs focus:outline-none focus:border-zinc-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-400 font-medium block mb-1">Window (Seconds)</label>
                <input
                  type="number"
                  min="10"
                  max="86400"
                  value={formData.harvesting_window_seconds || 300}
                  onChange={(e) => setFormData({ ...formData, harvesting_window_seconds: parseInt(e.target.value) || 10 })}
                  className="w-full px-3 py-1.5 bg-[#0a0c12] border border-white/[0.08] rounded-md text-zinc-200 font-mono text-xs focus:outline-none focus:border-zinc-500"
                />
              </div>
            </div>
          </div>

          {/* Repeated Authorization Failures */}
          <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] space-y-3 shadow-xs">
            <div>
              <span className="text-xs font-semibold text-zinc-200 uppercase tracking-wider block">
                Repeated Authorization Failures
              </span>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Escalates defense when an identity accumulates multiple denied attempts.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] text-zinc-400 font-medium block mb-1">Failures Limit</label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={formData.repeated_failures_threshold || 3}
                  onChange={(e) => setFormData({ ...formData, repeated_failures_threshold: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-1.5 bg-[#0a0c12] border border-white/[0.08] rounded-md text-zinc-200 font-mono text-xs focus:outline-none focus:border-zinc-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-400 font-medium block mb-1">Window (Seconds)</label>
                <input
                  type="number"
                  min="5"
                  max="3600"
                  value={formData.repeated_failures_window_seconds || 60}
                  onChange={(e) => setFormData({ ...formData, repeated_failures_window_seconds: parseInt(e.target.value) || 5 })}
                  className="w-full px-3 py-1.5 bg-[#0a0c12] border border-white/[0.08] rounded-md text-zinc-200 font-mono text-xs focus:outline-none focus:border-zinc-500"
                />
              </div>
            </div>
          </div>

          {/* Suspicious Request Burst */}
          <div className="p-4 rounded-xl bg-[#0f1118] border border-white/[0.08] space-y-3 shadow-xs">
            <div>
              <span className="text-xs font-semibold text-zinc-200 uppercase tracking-wider block">
                Suspicious Request Burst
              </span>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Flags request volumes substantially exceeding baseline velocity.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] text-zinc-400 font-medium block mb-1">Burst Limit (Requests)</label>
                <input
                  type="number"
                  min="2"
                  max="500"
                  value={formData.burst_threshold || 10}
                  onChange={(e) => setFormData({ ...formData, burst_threshold: parseInt(e.target.value) || 2 })}
                  className="w-full px-3 py-1.5 bg-[#0a0c12] border border-white/[0.08] rounded-md text-zinc-200 font-mono text-xs focus:outline-none focus:border-zinc-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-zinc-400 font-medium block mb-1">Window (Seconds)</label>
                <input
                  type="number"
                  min="1"
                  max="300"
                  value={formData.burst_window_seconds || 10}
                  onChange={(e) => setFormData({ ...formData, burst_window_seconds: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-1.5 bg-[#0a0c12] border border-white/[0.08] rounded-md text-zinc-200 font-mono text-xs focus:outline-none focus:border-zinc-500"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-[11px] text-zinc-500">
            Modifying policy thresholds requires <strong className="text-zinc-400">security_admin</strong> authorization.
          </span>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-teal-600 hover:bg-teal-500 active:scale-[0.99] rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Validating & Saving...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
