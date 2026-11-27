import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'accent' | 'paid';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

const variantStyles: Record<ButtonVariant, React.CSSProperties> = {
  primary: {
    backgroundColor: 'var(--brand-primary)',
    color: 'var(--brand-on-primary)',
    borderColor: 'var(--brand-primary)',
  },
  secondary: {
    backgroundColor: 'var(--bg-muted)',
    color: 'var(--text-primary)',
    borderColor: 'var(--border-strong)',
  },
  danger: {
    backgroundColor: 'var(--status-rejected-bg)',
    color: 'var(--status-rejected-text)',
    borderColor: 'var(--status-rejected-border)',
  },
  accent: {
    backgroundColor: 'var(--accent-stamp)',
    color: 'var(--accent-on-stamp)',
    borderColor: 'var(--accent-stamp)',
  },
  paid: {
    backgroundColor: 'var(--status-paid-bg)',
    color: 'var(--status-paid-text)',
    borderColor: 'var(--status-paid-border)',
  },
};

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  style,
  children,
  ...rest
}: ButtonProps) {
  const sizeClass = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm';
  const widthClass = fullWidth ? 'w-full' : '';
  return (
    <button
      className={`min-h-11 inline-flex items-center justify-center rounded-md border font-bold transition-colors ${sizeClass} ${widthClass} ${className}`}
      style={{ ...variantStyles[variant], ...style }}
      {...rest}
    >
      {children}
    </button>
  );
}
