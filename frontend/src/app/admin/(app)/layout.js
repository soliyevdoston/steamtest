'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { getStoredRole, clearSession } from '@/lib/auth';
import api from '@/lib/api';

const NAV = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: '📊' },
  { href: '/admin/groups', label: 'Guruhlar', icon: '👥' },
  { href: '/admin/tests', label: 'Testlar', icon: '📝' },
  { href: '/admin/results', label: 'Natijalar', icon: '📈' },
  { href: '/admin/retake', label: 'Qayta yechish', icon: '🔄' },
];

export default function AdminLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingRetake, setPendingRetake] = useState(0);

  useEffect(() => {
    const role = getStoredRole();
    if (role !== 'admin') { router.replace('/admin/login'); }
  }, [router]);

  useEffect(() => {
    api.get('/api/retake?status=pending').then(({ data }) => setPendingRetake(data.length)).catch(() => {});
  }, [pathname]);

  const logout = () => { clearSession(); router.push('/login'); };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-indigo-900 text-white transform transition-transform lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:static lg:flex lg:flex-col`}>
        <div className="p-5 border-b border-indigo-800">
          <img src="/logo-white.svg" alt="SteamTest" className="h-9" />
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${active ? 'bg-indigo-700 text-white' : 'text-indigo-200 hover:bg-indigo-800 hover:text-white'}`}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
                {item.href === '/admin/retake' && pendingRetake > 0 && (
                  <span className="ml-auto bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5">{pendingRetake}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-indigo-800">
          <button onClick={logout} className="flex items-center gap-2 text-indigo-200 hover:text-white text-sm w-full px-3 py-2 rounded-lg hover:bg-indigo-800 transition-colors">
            <span>🚪</span> Chiqish
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 h-14 flex items-center px-4 gap-3 sticky top-0 z-20">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-1 rounded-md text-slate-500 hover:text-slate-700">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Admin panel</span>
        </header>
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
