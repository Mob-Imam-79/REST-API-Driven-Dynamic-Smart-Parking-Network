import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: string;
  trendPositive?: boolean;
  colorScheme?: 'blue' | 'emerald' | 'amber' | 'purple' | 'rose';
}

const colorStyles = {
  blue: {
    iconBg: 'bg-blue-50 text-brand-600',
    border: 'hover:border-blue-200',
  },
  emerald: {
    iconBg: 'bg-emerald-50 text-emerald-600',
    border: 'hover:border-emerald-200',
  },
  amber: {
    iconBg: 'bg-amber-50 text-amber-600',
    border: 'hover:border-amber-200',
  },
  purple: {
    iconBg: 'bg-purple-50 text-purple-600',
    border: 'hover:border-purple-200',
  },
  rose: {
    iconBg: 'bg-rose-50 text-rose-600',
    border: 'hover:border-rose-200',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendPositive,
  colorScheme = 'blue',
}) => {
  const styles = colorStyles[colorScheme];

  return (
    <div className={`bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs transition-all duration-200 ${styles.border}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</span>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${styles.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-2xl font-bold text-slate-900 tracking-tight">{value}</span>
        {trend && (
          <span
            className={`text-xs font-semibold ${
              trendPositive ? 'text-emerald-600' : 'text-slate-500'
            }`}
          >
            {trend}
          </span>
        )}
      </div>

      {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
    </div>
  );
};
