import { cn } from '@/lib/utils';

export function LogoIcon({ size = 28, className = '', ...props }) {
  const ringRadius = 5;
  const stroke = 1.4;
  const cy = 8;
  const gap = 5.5;
  const cxMid = 16;
  const cxLeft = cxMid - gap * 2;
  const cxRight = cxMid + gap * 2;

  return (
    <span
      style={{ width: size, height: size * (16 / 32), minWidth: size }}
      className={cn('inline-block align-middle', className)}
      {...props}
    >
      <svg viewBox="0 0 32 16" width="100%" height="100%" fill="none" aria-hidden="true">
        <circle cx={cxLeft} cy={cy} r={ringRadius} stroke="currentColor" strokeWidth={stroke} fill="none" />
        <circle cx={cxMid} cy={cy} r={ringRadius} fill="#6366f1" />
        <path
          d="M13 8.2 L15.3 10.4 L19 6.4"
          stroke="white" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none"
        />
        <circle cx={cxRight} cy={cy} r={ringRadius} stroke="currentColor" strokeWidth={stroke} fill="none" />
      </svg>
    </span>
  );
}

export function LogoWordmark({ className = '', size = 'md' }) {
  const text = size === 'sm' ? 'text-[13px]' : size === 'lg' ? 'text-lg' : 'text-[15px]';
  return (
    <span className={cn('font-bold tracking-tight', text, className)}>
      <span className="text-[var(--color-fg)]">Steam</span>
      <span className="text-[var(--color-accent)]">Test</span>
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
