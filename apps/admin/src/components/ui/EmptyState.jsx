import { cn } from '@/lib/utils';

export function EmptyState({ icon: Icon, title, description, action, className = '', size = 'md' }) {
  const padding = size === 'sm' ? 'py-6' : size === 'lg' ? 'py-16' : 'py-10';
  return (
    <div className={cn('flex flex-col items-center justify-center text-center', padding, className)}>
      {Icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-bg-muted)] mb-3 text-[var(--color-fg-muted)]">
          <Icon size={20} />
        </div>
      )}
      {title && <h3 className="font-semibold text-[var(--color-fg)] mb-1">{title}</h3>}
      {description && (
        <p className="text-sm text-[var(--color-fg-muted)] max-w-sm mx-auto">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
