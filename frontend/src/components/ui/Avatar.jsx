import { cn } from '@/lib/utils';

const sizes = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
};

const COLORS = [
  'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
  'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
];

function colorForName(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash << 5) - hash + name.charCodeAt(i);
    hash |= 0;
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?';
}

export function Avatar({ name = '', src = '', size = 'md', className = '', ...props }) {
  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Avatar'}
        className={cn('rounded-full object-cover', sizes[size], className)}
        {...props}
      />
    );
  }
  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-full font-semibold tracking-tight',
        colorForName(name),
        sizes[size],
        className
      )}
      {...props}
    >
      {initials(name)}
    </div>
  );
}
