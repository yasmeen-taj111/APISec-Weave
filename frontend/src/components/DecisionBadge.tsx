import React from 'react';

interface DecisionBadgeProps {
  decision: 'ALLOW' | 'ALERT' | 'BLOCK' | string;
  size?: 'sm' | 'md';
}

export const DecisionBadge: React.FC<DecisionBadgeProps> = ({ decision, size = 'md' }) => {
  const isSm = size === 'sm';
  const py = isSm ? 'py-0.5' : 'py-1';
  const px = isSm ? 'px-2' : 'px-2.5';
  const textSize = isSm ? 'text-[10px]' : 'text-[11px]';

  if (decision === 'ALLOW') {
    return (
      <span className={`inline-flex items-center gap-1.5 ${px} ${py} rounded font-mono font-semibold tracking-wide ${textSize} bg-emerald-500/[0.08] text-emerald-400 border border-emerald-500/25`}>
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        ALLOW
      </span>
    );
  }

  if (decision === 'ALERT') {
    return (
      <span className={`inline-flex items-center gap-1.5 ${px} ${py} rounded font-mono font-semibold tracking-wide ${textSize} bg-amber-500/[0.08] text-amber-400 border border-amber-500/25`}>
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
        ALERT
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 ${px} ${py} rounded font-mono font-semibold tracking-wide ${textSize} bg-rose-500/[0.08] text-rose-400 border border-rose-500/25`}>
      <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
      BLOCK
    </span>
  );
};
