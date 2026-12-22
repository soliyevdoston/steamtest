import { cn } from '@/lib/utils';

const TONES = {
  slate:   { iconBg: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',   accent: 'text-zinc-700 dark:text-zinc-300' },
  blue:    { iconBg: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',   accent: 'text-zinc-700 dark:text-zinc-300' },
  emerald: { iconBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300', accent: 'text-emerald-700 dark:text-emerald-300' },
  amber:   { iconBg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',   accent: 'text-amber-700 dark:text-amber-300' },
  rose:    { iconBg: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',       accent: 'text-rose-700 dark:text-rose-300' },
  violet:  { iconBg: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',   accent: 'text-zinc-700 dark:text-zinc-300' },
  cyan:    { iconBg: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',   accent: 'text-zinc-700 dark:text-zinc-300' },
  indigo:  { iconBg: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',   accent: 'text-zinc-700 dark:text-zinc-300' },
};

export function StatCard({ label, value, icon: Icon, tone = 'slate', trend, hint, className = '', ...props }) {
  const t = TONES[tone] || TONES.slate;
  return (
    <div
      className={cn(
        'group relative rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]',
        'p-4 transition-all duration-200',
        'hover:border-[var(--color-fg-subtle)] hover:shadow-[var(--shadow-md)] hover:-translate-y-[1px]',
        className
      )}
      {...props}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <span className="text-[11px] font-medium text-[var(--color-fg-muted)] uppercase tracking-wider">
          {label}
        </span>
        {Icon && (
          <div className={cn('flex h-7 w-7 items-center justify-center rounded-md transition-transform group-hover:scale-110', t.iconBg)}>
            <Icon size={13} strokeWidth={2.25} />
          </div>
        )}
      </div>
      <div className="flex items-baseline gap-2">
        <div className="text-2xl font-bold tracking-tight">{value}</div>
        {trend && <span className={cn('text-xs font-medium', t.accent)}>{trend}</span>}
      </div>
      {hint && <div className="text-xs text-[var(--color-fg-muted)] mt-1.5">{hint}</div>}
    </div>
  );
}
