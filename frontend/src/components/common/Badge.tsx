import React from 'react';
import { SlotStatus } from '../../types';

interface BadgeProps {
  status: SlotStatus | 'ONLINE' | 'OFFLINE' | 'ACTIVE' | 'COMPLETED' | 'ERROR' | string;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({ status, size = 'md' }) => {
  const norm = (status || '').toUpperCase();

  let colorClass = 'bg-slate-100 text-slate-700 border-slate-200';
  let dotClass = 'bg-slate-400';

  if (norm === 'AVAILABLE' || norm === 'ONLINE') {
    colorClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    dotClass = 'bg-emerald-500';
  } else if (norm === 'OCCUPIED' || norm === 'OFFLINE') {
    colorClass = 'bg-rose-50 text-rose-700 border-rose-200';
    dotClass = 'bg-rose-500';
  } else if (norm === 'ACTIVE') {
    colorClass = 'bg-blue-50 text-brand-700 border-blue-200';
    dotClass = 'bg-brand-500';
  } else if (norm === 'COMPLETED') {
    colorClass = 'bg-slate-50 text-slate-600 border-slate-200';
    dotClass = 'bg-slate-400';
  } else if (norm === 'SENSOR_ERROR' || norm === 'ERROR') {
    colorClass = 'bg-amber-50 text-amber-700 border-amber-200';
    dotClass = 'bg-amber-500';
  }

  const padding = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${colorClass} ${padding}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`}></span>
      <span>{norm.replace('_', ' ')}</span>
    </span>
  );
};
