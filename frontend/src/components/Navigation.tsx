import React from 'react';
import { LayoutDashboard, FlaskConical, Activity, Search, Network, Sliders } from 'lucide-react';

export type TabKey = 'overview' | 'replay' | 'monitor' | 'investigation' | 'graph' | 'policy';

interface NavigationProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  replayCount?: number;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, onTabChange }) => {
  const tabs = [
    {
      key: 'overview' as TabKey,
      label: 'Security Overview',
      icon: LayoutDashboard,
      desc: 'Security Posture & Metrics'
    },
    {
      key: 'replay' as TabKey,
      label: 'Attack Replay Lab',
      icon: FlaskConical,
      badge: 'DUAL-ENGINE LAB',
      desc: 'Baseline vs Protected Comparison'
    },
    {
      key: 'monitor' as TabKey,
      label: 'Request Monitor',
      icon: Activity,
      desc: 'Live Event Pipeline'
    },
    {
      key: 'investigation' as TabKey,
      label: 'Threat Investigation',
      icon: Search,
      desc: 'Context & Threat Attribution'
    },
    {
      key: 'graph' as TabKey,
      label: 'Intent Graph',
      icon: Network,
      desc: 'Identity Access Topology'
    },
    {
      key: 'policy' as TabKey,
      label: 'Policy Engine',
      icon: Sliders,
      desc: 'Firewall Modes & Thresholds'
    }
  ];

  return (
    <nav className="border-b border-white/[0.07] bg-[#0c0e14] px-6">
      <div className="max-w-7xl mx-auto flex items-center gap-1 overflow-x-auto py-2 scrollbar-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;

          return (
            <button
              key={tab.key}
              onClick={() => onTabChange(tab.key)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium transition-all whitespace-nowrap cursor-pointer select-none ${
                isActive
                  ? 'bg-white/[0.08] text-white border border-white/[0.12] shadow-xs'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.03] border border-transparent'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 transition-colors ${
                  isActive ? 'text-teal-400' : 'text-zinc-500'
                }`}
              />
              <span className={isActive ? 'font-semibold text-zinc-100' : 'text-zinc-400'}>
                {tab.label}
              </span>
              {tab.badge && (
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-mono tracking-wider font-semibold uppercase ${
                    isActive
                      ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                      : 'bg-zinc-800 text-zinc-400 border border-zinc-700/60'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
