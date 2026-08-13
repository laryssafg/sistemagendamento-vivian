import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-2xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98]';

  const sizeStyles = {
    sm: 'px-3.5 py-1.5 text-xs gap-1.5',
    md: 'px-4.5 py-2.5 text-sm gap-2',
    lg: 'px-6 py-3.5 text-base gap-2.5 font-semibold',
  };

  const variantStyles = {
    primary: 'bg-gradient-to-r from-[#8B5E5E] to-[#A66E6E] hover:from-[#7A5050] hover:to-[#965E5E] text-white shadow-md shadow-[#8B5E5E]/20 focus:ring-[#E8C1C1]',
    secondary: 'bg-white/60 hover:bg-white/90 text-[#8B5E5E] border border-white/80 shadow-2xs backdrop-blur-md focus:ring-[#E8C1C1]',
    outline: 'border border-[#E8C1C1] hover:border-[#8B5E5E] bg-white/40 hover:bg-[#E8C1C1]/20 text-[#8B5E5E] backdrop-blur-md focus:ring-[#E8C1C1]',
    ghost: 'text-[#8B5E5E] hover:bg-white/50 hover:text-[#5D4037] backdrop-blur-xs focus:ring-[#E8C1C1]',
    danger: 'bg-rose-500/90 hover:bg-rose-600 text-white shadow-sm focus:ring-rose-300',
    success: 'bg-emerald-600/90 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-200/50 focus:ring-emerald-300',
  };

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <>
          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          Carregando...
        </>
      ) : (
        <>
          {leftIcon && <span className="shrink-0">{leftIcon}</span>}
          <span>{children}</span>
          {rightIcon && <span className="shrink-0">{rightIcon}</span>}
        </>
      )}
    </button>
  );
};

