import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'emerald' | 'amber' | 'rose' | 'slate' | 'navy' | 'outline' | 'mint' | 'gray';
  dot?: boolean;
  className?: string;
}

export function Badge({
  children,
  variant = 'gray',
  dot = false,
  className = '',
}: BadgeProps) {
  const variantStyles = {
    emerald: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
    mint: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
    amber: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
    rose: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
    slate: 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]',
    gray: 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]',
    navy: 'bg-[#F1F5F9] text-[#1E293B] border-[#CBD5E1]',
    outline: 'bg-white text-[#6B7280] border-[#E5E7EB]',
  };

  const dotColors = {
    emerald: 'bg-[#10B981]',
    mint: 'bg-[#10B981]',
    amber: 'bg-[#F59E0B]',
    rose: 'bg-[#EF4444]',
    slate: 'bg-[#64748B]',
    gray: 'bg-[#64748B]',
    navy: 'bg-[#334155]',
    outline: 'bg-[#9CA3AF]',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${variantStyles[variant] || variantStyles.gray} ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full mr-1.5 shrink-0 ${dotColors[variant] || dotColors.gray}`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}

export function StatusDot({
  status,
  label,
}: {
  status: 'active' | 'pending' | 'error' | 'neutral';
  label?: string;
}) {
  const statusColors = {
    active: 'bg-[#10B981]',
    pending: 'bg-[#F59E0B] animate-pulse',
    error: 'bg-[#EF4444]',
    neutral: 'bg-[#9CA3AF]',
  };

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-[#6B7280]">
      <span className={`w-2 h-2 rounded-full shrink-0 ${statusColors[status]}`} />
      {label && <span>{label}</span>}
    </span>
  );
}
