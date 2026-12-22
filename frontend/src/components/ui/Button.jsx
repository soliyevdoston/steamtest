import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const variants = {
  primary: [
    'bg-[var(--color-accent)] text-[var(--color-accent-fg)]',
    'hover:bg-[var(--color-accent-hover)]',
    'active:scale-[0.97]',
    'shadow-[inset_0_1px_0_0_rgb(255_255_255_/_0.08),_var(--shadow-xs)]',
  ].join(' '),
  secondary: [
    'bg-[var(--color-bg-muted)] text-[var(--color-fg)]',
    'hover:bg-[var(--color-border)]',
    'active:scale-[0.97]',
  ].join(' '),
  ghost: [
    'bg-transparent text-[var(--color-fg-muted)]',
    'hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-fg)]',
  ].join(' '),
  outline: [
    'border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-fg)]',
    'hover:bg-[var(--color-bg-subtle)] hover:border-[var(--color-fg-subtle)]',
    'active:scale-[0.97]',
    'shadow-[var(--shadow-xs)]',
  ].join(' '),
  danger: [
    'bg-[var(--color-danger)] text-white',
    'hover:opacity-90',
    'active:scale-[0.97]',
    'shadow-[var(--shadow-xs)]',
  ].join(' '),
  success: [
    'bg-[var(--color-success)] text-white',
    'hover:opacity-90',
    'active:scale-[0.97]',
    'shadow-[var(--shadow-xs)]',
  ].join(' '),
};

const sizes = {
  xs: 'h-7 px-2.5 text-xs gap-1 rounded-md',
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-md',
  md: 'h-9 px-3.5 text-[13px] gap-1.5 rounded-md',
  lg: 'h-10 px-4 text-sm gap-2 rounded-lg',
  xl: 'h-11 px-5 text-[15px] gap-2 rounded-lg',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  type = 'button',
  disabled,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium whitespace-nowrap transition-all',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)]',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
        'select-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 size={13} className="animate-spin" />}
      {children}
    </button>
  );
}

export function IconButton({ variant = 'ghost', size = 'md', className = '', ...props }) {
  const sizeMap = {
    xs: 'h-7 w-7',
    sm: 'h-8 w-8',
    md: 'h-9 w-9',
    lg: 'h-10 w-10',
  };
  return (
    <Button variant={variant} className={cn('p-0', sizeMap[size], className)} {...props} />
  );
}
