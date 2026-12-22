'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, BarChart2 } from 'lucide-react';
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
    { section: 'O\'quvchi', href: '/dashboard', label: 'Testlar', icon: FileText },
    { section: 'O\'quvchi', href: '/results', label: 'Natijalarim', icon: BarChart2 },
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
