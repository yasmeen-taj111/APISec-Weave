import React from 'react';
import { Shield, RefreshCw, RotateCcw, ChevronDown, Check, UserCheck } from 'lucide-react';
import { User, PolicyConfig } from '../types';

interface HeaderProps {
  currentUser: User | null;
  demoUsers: User[];
  onSelectUser: (user: User) => void;
  policy: PolicyConfig | null;
  onRefresh: () => void;
  onResetDemo: () => void;
  loading: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  demoUsers,
  onSelectUser,
  policy,
  onRefresh,
  onResetDemo,
  loading
}) => {
  const getRoleBadge = (role: string) => {
    if (role === 'security_admin') return 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10';
    return 'text-slate-400 border-white/10 bg-white/[0.04]';
  };

  return (
    <header className="border-b border-white/[0.08] bg-[#0c0e15]/95 backdrop-blur-md sticky top-0 z-40 px-6 py-3">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Brand identity */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#141824] border border-sky-500/30 flex items-center justify-center text-sky-400 shadow-sm">
            <Shield className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-bold tracking-tight text-white">APISec Weave</span>
              <span className="text-slate-600">•</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono tracking-wide text-zinc-400 bg-white/[0.04] border border-white/[0.08]">
                CyberShield 2026 / Track 2
              </span>
              {policy && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-medium border ${
                    policy.mode === 'enforcement'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                      : 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${policy.mode === 'enforcement' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                  {policy.mode.toUpperCase()}
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-400 font-normal m-0 mt-0.5 flex items-center gap-2">
              <span>Context-Aware API Access Firewall</span>
              <span className="text-zinc-600">—</span>
              <span className="text-zinc-500 italic">“Connect the access. Catch the abuse.”</span>
            </p>
          </div>
        </div>

        {/* Action Controls & Enterprise Identity Switcher */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Identity switcher styled as an enterprise account selector */}
          <div className="relative flex items-center bg-[#13151f] hover:bg-[#181a26] border border-white/[0.09] hover:border-white/[0.15] rounded-lg transition-colors px-3 py-1.5 shadow-sm">
            <div className="flex items-center gap-2 mr-2">
              <div className="w-5 h-5 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center font-mono text-[10px] font-bold">
                {currentUser?.username.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="flex flex-col text-left">
                <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-400 font-medium leading-none">
                  Active Context
                </span>
                <span className="text-xs font-semibold text-zinc-200 leading-tight mt-0.5">
                  {currentUser?.full_name || 'Select Identity'}
                </span>
              </div>
            </div>

            <div className="h-5 w-px bg-white/[0.08] mx-1" />

            <select
              aria-label="Active Context Identity"
              className="bg-transparent text-[11px] font-mono text-zinc-300 focus:outline-none cursor-pointer pr-4 appearance-none"
              value={currentUser?.username || ''}
              onChange={(e) => {
                const u = demoUsers.find((x) => x.username === e.target.value);
                if (u) onSelectUser(u);
              }}
            >
              {demoUsers.map((u) => (
                <option key={u.id} value={u.username} className="bg-[#12141d] text-zinc-200 py-1">
                  {u.username} [{u.role} @ {u.tenant_id}] — {u.full_name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500 pointer-events-none absolute right-2.5" />
          </div>

          {/* Quick Refresh */}
          <button
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-300 bg-[#13151f] hover:bg-[#181a26] hover:text-white border border-white/[0.09] hover:border-white/[0.16] rounded-lg transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
            title="Refresh metrics and audit events"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-sky-400' : 'text-zinc-400'}`} />
            <span>Sync</span>
          </button>

          {/* Reset Demo State */}
          <button
            onClick={onResetDemo}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-300/90 bg-rose-500/[0.06] hover:bg-rose-500/[0.12] hover:text-rose-200 border border-rose-500/20 hover:border-rose-500/35 rounded-lg transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
            title="Restore deterministic clean seed database state"
          >
            <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
            <span>Reset Demo</span>
          </button>
        </div>
      </div>
    </header>
  );
};
