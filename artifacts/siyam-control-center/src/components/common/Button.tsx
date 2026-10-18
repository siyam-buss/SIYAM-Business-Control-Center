import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'gold';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'secondary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      className = '',
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium rounded-lg transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]/30';

    const sizeStyles = {
      sm: 'px-2.5 py-1 text-xs gap-1.5 h-8',
      md: 'px-4 py-2 text-xs font-medium gap-2 h-9',
      lg: 'px-5 py-2.5 text-sm font-medium gap-2.5 h-10',
      icon: 'w-8 h-8 p-1.5 justify-center',
    };

    const variantStyles = {
      primary:
        'bg-[#10B981] hover:bg-[#059669] text-white font-medium border border-transparent active:bg-[#047857]',
      gold:
        'bg-[#10B981] hover:bg-[#059669] text-white font-medium border border-transparent active:bg-[#047857]',
      secondary:
        'bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#E5E7EB] hover:border-[#D1D5DB] active:bg-[#F1F5F9]',
      outline:
        'bg-white hover:bg-[#F8FAFC] text-[#111827] border border-[#E5E7EB] hover:border-[#D1D5DB]',
      ghost:
        'bg-transparent hover:bg-[#F8FAFC] text-[#6B7280] hover:text-[#111827]',
      danger:
        'bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#EF4444] border border-[#FECACA]',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        {children}
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
