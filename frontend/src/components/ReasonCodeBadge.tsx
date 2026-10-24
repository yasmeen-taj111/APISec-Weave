import React from 'react';

interface ReasonCodeBadgeProps {
  reasonCode: string;
}

export const ReasonCodeBadge: React.FC<ReasonCodeBadgeProps> = ({ reasonCode }) => {
  let style = 'bg-white/[0.03] text-slate-300 border-white/[0.08]';

  if (reasonCode === 'AUTHORIZED_REQUEST') {
    style = 'bg-emerald-500/[0.06] text-emerald-300 border-emerald-500/20';
  } else if (reasonCode === 'RESOURCE_OWNERSHIP_MISMATCH') {
    style = 'bg-rose-500/[0.08] text-rose-300 border-rose-500/25 font-semibold';
  } else if (reasonCode === 'TENANT_BOUNDARY_VIOLATION') {
    style = 'bg-purple-500/[0.08] text-purple-300 border-purple-500/25 font-semibold';
  } else if (reasonCode === 'ENUMERATION_PATTERN' || reasonCode === 'HARVESTING_PATTERN') {
    style = 'bg-amber-500/[0.08] text-amber-300 border-amber-500/25';
  } else if (reasonCode === 'REPEATED_AUTH_FAILURES' || reasonCode === 'BEHAVIOUR_POLICY_BLOCK') {
    style = 'bg-rose-500/[0.08] text-rose-300 border-rose-500/25';
  } else if (reasonCode === 'FUNCTION_PERMISSION_DENIED') {
    style = 'bg-indigo-500/[0.08] text-indigo-300 border-indigo-500/25';
  }

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono tracking-tight border ${style}`}
      title={reasonCode}
    >
      {reasonCode}
    </span>
  );
};
