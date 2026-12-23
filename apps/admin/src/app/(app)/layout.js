'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { LayoutDashboard, Users, FileText, BarChart2, RefreshCw, MessageSquare } from 'lucide-react';
import { getStoredRole, clearSession } from '@/lib/auth';
import { DashboardShell } from '@/components/layout/DashboardShell';
import api from '@/lib/api';

export default function AdminLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pendingRetake, setPendingRetake] = useState(0);

  useEffect(() => {
    const role = getStoredRole();
    if (role !== 'admin') router.replace('/login');
  }, [router]);

  useEffect(() => {
    api.get('/api/retake?status=pending').then(({ data }) => setPendingRetake(data.length)).catch(() => {});
  }, [pathname]);

  const navItems = [
    { section: 'Asosiy', href: '/dashboard', label: 'Bosh sahifa', icon: LayoutDashboard },
    { section: 'Boshqaruv', href: '/groups', label: 'Guruhlar', icon: Users },
    { section: 'Boshqaruv', href: '/tests', label: 'Testlar', icon: FileText },
    { section: 'Boshqaruv', href: '/results', label: 'Natijalar', icon: BarChart2 },
    { section: 'Boshqaruv', href: '/retake', label: 'Qayta yechish', icon: RefreshCw, badge: pendingRetake || null },
    { section: 'Muloqot',   href: '/chat',   label: 'Chat',          icon: MessageSquare },
  ];

  const handleLogout = () => {
    clearSession();
    router.push('/login');
  };

  return (
    <DashboardShell
      navItems={navItems}
      user={{ name: 'Admin', role: 'Platform admini' }}
      onLogout={handleLogout}
    >
      {children}
    </DashboardShell>
  );
}
