import { cn } from '@/lib/utils';

export function Input({ className = '', error = false, ...props }) {
  return (
    <input
      className={cn(
        'h-9 w-full rounded-md border bg-[var(--color-bg)] px-3 text-[13px]',
        'placeholder:text-[var(--color-fg-subtle)]',
        'transition-shadow duration-150',
        'shadow-[var(--shadow-xs)]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)]',
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[var(--color-bg-subtle)]',
        error
          ? 'border-[var(--color-danger)] focus-visible:ring-[var(--color-danger)]'
          : 'border-[var(--color-border)] focus-visible:ring-[var(--color-accent)] focus-visible:border-[var(--color-accent)]',
        className
      )}
      {...props}
    />
  );
}

export function Textarea({ className = '', error = false, ...props }) {
  return (
    <textarea
      className={cn(
        'w-full rounded-md border bg-[var(--color-bg)] px-3 py-2 text-[13px]',
        'placeholder:text-[var(--color-fg-subtle)] resize-y',
        'shadow-[var(--shadow-xs)]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)]',
        'disabled:cursor-not-allowed disabled:opacity-50',
        error
          ? 'border-[var(--color-danger)] focus-visible:ring-[var(--color-danger)]'
          : 'border-[var(--color-border)] focus-visible:ring-[var(--color-accent)]',
        className
      )}
      {...props}
    />
  );
}

export function Select({ className = '', error = false, ...props }) {
  return (
    <select
      className={cn(
        'h-9 w-full rounded-md border bg-[var(--color-bg)] px-3 text-[13px]',
        'shadow-[var(--shadow-xs)]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)]',
        'disabled:cursor-not-allowed disabled:opacity-50',
        error
          ? 'border-[var(--color-danger)] focus-visible:ring-[var(--color-danger)]'
          : 'border-[var(--color-border)] focus-visible:ring-[var(--color-accent)]',
        className
      )}
      {...props}
    />
  );
}

export function Label({ className = '', required = false, children, ...props }) {
  return (
    <label
      className={cn('text-[12px] font-medium text-[var(--color-fg)] flex items-center gap-1', className)}
      {...props}
    >
      {children}
      {required && <span className="text-[var(--color-danger)] text-[10px]">*</span>}
    </label>
  );
}

export function Field({ label, children, error, hint, required = false, className = '' }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && <Label required={required}>{label}</Label>}
      {children}
      {hint && !error && (
        <p className="text-[11px] text-[var(--color-fg-subtle)] leading-relaxed">{hint}</p>
      )}
      {error && (
        <p className="text-[11px] text-[var(--color-danger)] flex items-center gap-1">
          <span className="inline-block h-1 w-1 rounded-full bg-current" />
          {error}
        </p>
      )}
    </div>
  );
}
