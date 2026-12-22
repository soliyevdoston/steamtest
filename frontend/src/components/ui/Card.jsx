import { cn } from '@/lib/utils';

const variants = {
  default: 'border border-[var(--color-border)] bg-[var(--color-bg)] shadow-[var(--shadow-xs)]',
  subtle: 'border border-[var(--color-border)] bg-[var(--color-bg-subtle)]',
  outline: 'border border-[var(--color-border)] bg-transparent',
  ghost: 'border-0 bg-[var(--color-bg-muted)]',
  raised: 'border border-[var(--color-border)] bg-[var(--color-bg)] shadow-[var(--shadow-md)]',
};

const paddings = {
  none: 'p-0',
  sm: 'p-3',
  md: 'p-4 sm:p-5',
  lg: 'p-6',
  xl: 'p-7 sm:p-8',
};

export function Card({ variant = 'default', padding = 'md', interactive = false, className = '', ...props }) {
  return (
    <div
      className={cn(
        'rounded-xl',
        variants[variant],
        paddings[padding],
        interactive && 'card-hover cursor-pointer',
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className = '', ...props }) {
  return <div className={cn('mb-4 flex flex-col gap-1', className)} {...props} />;
}

export function CardTitle({ className = '', as: Component = 'h3', ...props }) {
  return (
    <Component
      className={cn('text-[15px] font-semibold text-[var(--color-fg)] tracking-tight leading-tight', className)}
      {...props}
    />
  );
}

export function CardDescription({ className = '', ...props }) {
  return (
    <p className={cn('text-sm text-[var(--color-fg-muted)] leading-relaxed', className)} {...props} />
  );
}

export function CardFooter({ className = '', ...props }) {
  return (
    <div
      className={cn('mt-4 pt-4 border-t border-[var(--color-border-subtle)] flex items-center', className)}
      {...props}
    />
  );
}
