import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'glass' | 'interactive';
}

export function Card({
  children,
  variant = 'default',
  className = '',
  ...props
}: CardProps) {
  const variantStyles = {
    default: 'bg-white border border-[#E5E7EB] rounded-lg',
    elevated: 'bg-white border border-[#E5E7EB] rounded-lg shadow-xs',
    glass: 'bg-white border border-[#E5E7EB] rounded-lg',
    interactive:
      'bg-white border border-[#E5E7EB] hover:border-[#10B981]/50 rounded-lg transition-colors duration-150 cursor-pointer',
  };

  return (
    <div className={`${variantStyles[variant]} p-5 ${className}`} {...props}>
      {children}
    </div>
  );
}

export interface KpiCardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  currencyPrefix?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  kicker?: string;
}

export function KpiCard({
  title,
  value,
  change,
  changeType = 'neutral',
  currencyPrefix,
  subtitle,
  icon,
  kicker,
}: KpiCardProps) {
  const changeColors = {
    positive: 'text-[#10B981]',
    negative: 'text-[#EF4444]',
    neutral: 'text-[#6B7280]',
  };

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col justify-between transition-colors duration-150 hover:border-[#D1D5DB]">
      <div className="flex items-start justify-between gap-2">
        <div>
          {kicker && (
            <span className="text-[11px] font-medium tracking-wide text-[#10B981] uppercase block mb-1">
              {kicker}
            </span>
          )}
          <h3 className="text-xs font-medium text-[#6B7280]">{title}</h3>
        </div>
        {icon && (
          <div className="w-8 h-8 rounded-md bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center text-[#6B7280]">
            {icon}
          </div>
        )}
      </div>

      <div className="mt-3.5">
        <div className="flex items-baseline gap-1">
          {currencyPrefix && (
            <span className="text-sm font-semibold text-[#6B7280]">
              {currencyPrefix}
            </span>
          )}
          <span className="text-2xl font-semibold text-[#111827] tracking-tight tabular-nums">
            {value}
          </span>
        </div>

        {(change || subtitle) && (
          <div className="flex items-center gap-2 mt-2 text-xs">
            {change && (
              <span className={`font-medium tabular-nums flex items-center ${changeColors[changeType]}`}>
                {change}
              </span>
            )}
            {change && subtitle && <span className="text-[#9CA3AF]">·</span>}
            {subtitle && <span className="text-[#6B7280]">{subtitle}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
