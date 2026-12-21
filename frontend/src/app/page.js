'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getStoredRole } from '@/lib/auth';

export default function HomePage() {
  const router = useRouter();
  useEffect(() => {
    const role = getStoredRole();
    if (role === 'admin') router.replace('/admin/dashboard');
    else if (role === 'student') router.replace('/student/dashboard');
    else router.replace('/login');
  }, [router]);
  return null;
}
