import React from 'react';

const KPICard: React.FC<{
  label: string;
  value: string | number;
  subtitle?: string;
  colorClass?: string;
}> = ({ label, value, subtitle, colorClass = 'bg-[var(--color-accent)]' }) => {
  return (
    <div className="card flex flex-col justify-between overflow-hidden relative">
      <div>
        <p className="text-[10px] font-bold text-[var(--color-text-secondary)] uppercase tracking-wider mb-1">{label}</p>
        <h3 className="text-3xl font-display font-bold leading-none">{value}</h3>
        {subtitle && <p className="text-xs text-[var(--color-text-secondary)] mt-2">{subtitle}</p>}
      </div>
      <div className={`absolute bottom-0 left-0 h-1 w-full ${colorClass} opacity-40`} />
    </div>
  );
};

export default KPICard;
