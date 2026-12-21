'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { getStoredRole, getStoredUser, clearSession } from '@/lib/auth';

const NAV = [
  { href: '/student/dashboard', label: 'Testlar', icon: '📝' },
  { href: '/student/results', label: 'Natijalarim', icon: '📊' },
];

export default function StudentLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const role = getStoredRole();
    if (role !== 'student') { router.replace('/student/login'); return; }
    setUser(getStoredUser());
  }, [router]);

  const logout = () => { clearSession(); router.push('/login'); };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Top navbar */}
      <header className="bg-indigo-900 text-white sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <img src="/logo-white.svg" alt="SteamTest" className="h-8" />
            <nav className="flex gap-1">
              {NAV.map((item) => {
                const active = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${active ? 'bg-indigo-700 text-white' : 'text-indigo-200 hover:bg-indigo-800 hover:text-white'}`}
                  >
                    <span>{item.icon}</span>
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {user && <span className="text-indigo-200 text-sm hidden sm:block">{user.fullName || user.username}</span>}
            <button onClick={logout} className="text-indigo-200 hover:text-white text-sm flex items-center gap-1 px-2 py-1 rounded hover:bg-indigo-800">
              <span>🚪</span>
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-6">
        {children}
      </main>
    </div>
  );
}
