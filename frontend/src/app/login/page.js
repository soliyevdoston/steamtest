'use client';
import Link from 'next/link';
import { Shield, GraduationCap, ArrowRight, Check, LogIn } from 'lucide-react';
import { LogoIcon, LogoWordmark } from '@/components/ui/Logo';

const ROLES = [
  {
    href: '/admin/login',
    title: 'Admin',
    desc: 'Test yaratish, guruhlarni boshqarish va natijalarni tahlil qilish.',
    icon: Shield,
    dot: 'bg-[var(--color-accent)]',
    features: [
      'Test yaratish va boshqarish',
      'Guruh va o\'quvchilarni boshqarish',
      'Natijalar va statistika',
    ],
  },
  {
    href: '/student/login',
    title: 'O\'quvchi',
    desc: 'Testlarni yeching, natijalaringizni kuzating.',
    icon: GraduationCap,
    dot: 'bg-emerald-500',
    features: [
      'Faol testlarga kirish',
      'Natijalarni ko\'rish',
      'Qayta yechish so\'rovi',
    ],
  },
];

export default function SelectLoginPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-[var(--color-bg-subtle)]">
      <Link href="/" className="inline-flex items-center gap-2 mb-10 hover:opacity-80 transition-opacity text-[var(--color-fg)]">
        <LogoIcon size={42} />
        <span aria-hidden="true" className="h-4 w-px bg-[var(--color-border)]" />
        <LogoWordmark />
      </Link>

      <div className="text-center mb-8 max-w-sm">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--color-fg-muted)] px-3 py-1 rounded-full bg-[var(--color-bg-muted)] mb-4">
          <LogIn size={11} /> Hisobga kirish
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">Xush kelibsiz</h1>
        <p className="text-[var(--color-fg-muted)] text-sm">Rolingizni tanlang va kabinetingizga kiring</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-xl mb-6">
        {ROLES.map(({ href, title, desc, icon: Icon, dot, features }) => (
          <Link
            key={href}
            href={href}
            className="group relative flex flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-5 shadow-[var(--shadow-xs)] hover:shadow-[var(--shadow-md)] hover:border-[var(--color-fg-subtle)] hover:-translate-y-[2px] transition-all"
          >
            <div className="flex items-start gap-3 mb-3">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-bg-muted)] text-[var(--color-fg)] shrink-0">
                <Icon size={18} strokeWidth={1.75} />
                <span className={`absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-[var(--color-bg)] ${dot}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-[15px]">{title}</div>
                <div className="text-[12px] text-[var(--color-fg-muted)] mt-0.5 leading-relaxed">{desc}</div>
              </div>
            </div>

            <ul className="flex flex-col gap-1.5 mb-4 flex-1">
              {features.map((f, i) => (
                <li key={i} className="flex items-center gap-2 text-[12px] text-[var(--color-fg-muted)]">
                  <Check size={12} className="shrink-0 text-emerald-500" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <div className="inline-flex items-center justify-between gap-1 px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-subtle)] group-hover:bg-[var(--color-fg)] group-hover:border-[var(--color-fg)] group-hover:text-[var(--color-bg)] transition-colors">
              <span className="text-[12px] font-medium">Kirish</span>
              <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>
        ))}
      </div>

      <div className="text-center border border-[var(--color-border)] rounded-xl px-6 py-4 bg-[var(--color-bg)]">
        <p className="text-sm text-[var(--color-fg-muted)] mb-2">Umumiy testga kirish?</p>
        <Link
          href="/take-test"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-accent)] hover:opacity-80 transition-opacity"
        >
          Test kodi bilan kirish <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  );
}
