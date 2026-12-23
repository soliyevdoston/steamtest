'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Home, FileText, BarChart2, TrendingUp, Trophy, User, MessageSquare } from 'lucide-react';
import { getStoredRole, getStoredUser, clearSession } from '@/lib/auth';
import { DashboardShell } from '@/components/layout/DashboardShell';

export default function StudentLayout({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const role = getStoredRole();
    if (role !== 'student') { router.replace('/login'); return; }
    setUser(getStoredUser());
  }, [router]);

  const navItems = [
    { section: 'ASOSIY',  href: '/dashboard',   label: 'Bosh sahifa', icon: Home       },
    { section: 'ASOSIY',  href: '/tests',        label: 'Testlar',     icon: FileText   },
    { section: 'ASOSIY',  href: '/results',      label: 'Natijalarim', icon: BarChart2  },
    { section: "O'SISH",  href: '/stats',        label: 'Statistika',  icon: TrendingUp },
    { section: "O'SISH",  href: '/leaderboard',  label: 'Reyting',     icon: Trophy     },
    { section: 'AKKOUNT', href: '/chat',          label: 'Chat',        icon: MessageSquare },
    { section: 'AKKOUNT', href: '/profile',      label: 'Profil',      icon: User       },
  ];

  const handleLogout = () => {
    clearSession();
    router.push('/login');
  };

  return (
    <DashboardShell
      navItems={navItems}
      user={user ? { name: user.fullName || user.username, role: 'O\'quvchi' } : null}
      onLogout={handleLogout}
    >
      {children}
    </DashboardShell>
  );
}
