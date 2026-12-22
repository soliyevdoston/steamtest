import { Cloud } from 'lucide-react';
import { cn } from '@/lib/utils';

export function LogoIcon({ size = 28, className = '' }) {
  return (
    <Cloud
      size={size}
      fill="currentColor"
      color="currentColor"
      strokeWidth={0}
      className={cn('inline-block align-middle text-[var(--color-fg)]', className)}
    />
  );
}

export function LogoWordmark({ className = '', size = 'md' }) {
  const text = size === 'sm' ? 'text-[13px]' : size === 'lg' ? 'text-lg' : 'text-[15px]';
  return (
    <span className={cn('font-bold tracking-tight', text, className)}>
      <span className="text-[var(--color-fg)]">Steam</span>
      <span className="text-[var(--color-fg-subtle)]">Test</span>
    </span>
  );
}

export function LogoLockup({ size = 28, wordmarkSize = 'md', className = '' }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoIcon size={size} />
      <span aria-hidden="true" className="h-5 w-px bg-[var(--color-border)]" />
      <LogoWordmark size={wordmarkSize} />
    </span>
  );
}
