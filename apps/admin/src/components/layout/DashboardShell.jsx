'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, LogOut, ChevronDown } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { LogoIcon, LogoWordmark } from '@/components/ui/Logo';
import { cn } from '@/lib/utils';

function groupNavItems(items) {
  const result = [];
  const grouped = {};
  for (const item of items) {
    const section = item.section || '';
    if (!grouped[section]) {
      grouped[section] = [];
      result.push({ label: section, items: grouped[section] });
    }
    grouped[section].push(item);
  }
  return result;
}

export function DashboardShell({ navItems = [], user, onLogout, children }) {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  const groups = groupNavItems(navItems);
  const activeItem = navItems.find(
    (i) => pathname === i.href || pathname.startsWith(i.href + '/')
  );

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-[60] w-60 transform border-r border-[var(--color-border)]',
          'bg-[var(--color-bg-subtle)] transition-transform',
          'lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:z-auto shrink-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-[var(--color-border)] px-4">
          <Link href="/" className="flex items-center gap-2 group text-[var(--color-fg)]">
            <LogoIcon size={42} className="transition-transform group-hover:scale-105" />
            <span aria-hidden="true" className="h-4 w-px bg-[var(--color-border)]" />
            <LogoWordmark size="sm" />
          </Link>
          <button
            className="lg:hidden p-2 -mr-2 text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]"
            onClick={() => setOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="p-2.5 flex flex-col gap-3 overflow-y-auto h-[calc(100vh-3.5rem)]">
          {groups.map((group, gi) => (
            <div key={gi}>
              {group.label && (
                <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-fg-subtle)]">
                  {group.label}
                </div>
              )}
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'group relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] transition-all',
                        isActive
                          ? 'bg-[var(--color-bg-muted)] text-[var(--color-fg)] font-medium shadow-[var(--shadow-xs)]'
                          : 'text-[var(--color-fg-muted)] hover:bg-[var(--color-bg-muted)]/70 hover:text-[var(--color-fg)]'
                      )}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1 h-4 w-0.5 bg-[var(--color-accent)] rounded-full" />
                      )}
                      {Icon && <Icon size={14} className="shrink-0" strokeWidth={isActive ? 2.5 : 2} />}
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge != null && item.badge > 0 && (
                        <Badge variant="danger" size="xs">{item.badge}</Badge>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="mt-auto pt-2 border-t border-[var(--color-border)]">
            {onLogout && (
              <button
                onClick={onLogout}
                className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] text-[var(--color-fg-muted)] hover:bg-[var(--color-bg-muted)]/70 hover:text-[var(--color-danger)] transition-all"
              >
                <LogOut size={14} />
                Chiqish
              </button>
            )}
          </div>
        </nav>
      </aside>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-[55] bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-bg)]/85 backdrop-blur">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
            <button
              className="lg:hidden p-2 -ml-2 text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]"
              onClick={() => setOpen(true)}
            >
              <Menu size={18} />
            </button>
            {activeItem && (
              <div className="flex items-center gap-2 text-sm">
                {activeItem.icon && <activeItem.icon size={14} className="text-[var(--color-fg-muted)]" />}
                <span className="font-medium hidden sm:inline">{activeItem.label}</span>
              </div>
            )}
            <div className="flex-1" />
            {user && (
              <div className="relative">
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex items-center gap-2 px-1.5 py-1 rounded-lg hover:bg-[var(--color-bg-muted)] transition-colors"
                >
                  <Avatar name={user.name || user.username || '?'} size="sm" />
                  <span className="text-sm font-medium hidden sm:inline max-w-[120px] truncate">
                    {user.name || user.username}
                  </span>
                  <ChevronDown size={14} className="text-[var(--color-fg-muted)] hidden sm:block" />
                </button>
                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 mt-2 w-48 z-50 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] shadow-[var(--shadow-lg)] py-1 animate-fade-in">
                      <div className="px-3 py-2 border-b border-[var(--color-border-subtle)]">
                        <div className="text-sm font-medium truncate">{user.name || user.username}</div>
                        {user.role && <div className="text-xs text-[var(--color-fg-muted)] mt-0.5">{user.role}</div>}
                      </div>
                      {onLogout && (
                        <button
                          onClick={() => { setMenuOpen(false); onLogout(); }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--color-danger)] hover:bg-[var(--color-bg-muted)]"
                        >
                          <LogOut size={14} /> Chiqish
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
