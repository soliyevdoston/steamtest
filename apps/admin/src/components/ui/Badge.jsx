import { cn } from '@/lib/utils';

const variants = {
  default: 'bg-[var(--color-bg-muted)] text-[var(--color-fg-muted)]',
  primary: 'bg-[var(--color-accent)] text-[var(--color-accent-fg)]',
  success: 'bg-[var(--color-success-bg)] text-[var(--color-success)]',
  warning: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)]',
  danger: 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
  info: 'bg-[var(--color-info-bg)] text-[var(--color-info)]',
  outline: 'border border-[var(--color-border)] text-[var(--color-fg-muted)]',
};

const sizes = {
  xs: 'text-[10px] px-1.5 py-0.5',
  sm: 'text-xs px-2 py-0.5',
  md: 'text-xs px-2.5 py-1',
};

export function Badge({ variant = 'default', size = 'sm', dot = false, className = '', children, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-medium rounded-md',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
