'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import Link from 'next/link';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [testsRes, groupsRes, retakeRes] = await Promise.all([
          api.get('/api/tests'),
          api.get('/api/groups'),
          api.get('/api/retake?status=pending'),
        ]);
        const tests = testsRes.data;
        const groups = groupsRes.data;
        setStats({
          tests: tests.length,
          activeTests: tests.filter((t) => t.isStarted).length,
          groups: groups.length,
          totalStudents: groups.reduce((s, g) => s + (g.studentCount || 0), 0),
          pendingRetake: retakeRes.data.length,
        });
      } catch {}
      setLoading(false);
    };
    fetchStats();
  }, []);

  const cards = stats ? [
    { label: 'Jami testlar', value: stats.tests, icon: '📝', color: 'bg-indigo-500', href: '/admin/tests' },
    { label: 'Faol testlar', value: stats.activeTests, icon: '▶️', color: 'bg-emerald-500', href: '/admin/tests' },
    { label: 'Guruhlar', value: stats.groups, icon: '👥', color: 'bg-blue-500', href: '/admin/groups' },
    { label: "O'quvchilar", value: stats.totalStudents, icon: '🎓', color: 'bg-purple-500', href: '/admin/groups' },
    { label: "Qayta yechish so'rovlari", value: stats.pendingRetake, icon: '🔄', color: 'bg-orange-500', href: '/admin/retake' },
  ] : [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
        <Link href="/admin/tests/create" className="btn-primary text-sm flex items-center gap-2">
          <span>+</span> Yangi test
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse"><div className="h-10 bg-slate-200 dark:bg-slate-700 rounded mb-3" /><div className="h-5 bg-slate-100 dark:bg-slate-600 rounded w-2/3" /></div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {cards.map((card) => (
            <Link key={card.label} href={card.href} className="card p-5 hover:shadow-md transition-shadow cursor-pointer group">
              <div className={`w-10 h-10 ${card.color} rounded-xl flex items-center justify-center text-xl mb-3`}>{card.icon}</div>
              <div className="text-3xl font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors">{card.value}</div>
              <div className="text-sm text-slate-500 mt-0.5">{card.label}</div>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 dark:text-white mb-4">Tezkor harakatlar</h2>
          <div className="space-y-2">
            <Link href="/admin/tests/create" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
              <span className="text-2xl">📄</span>
              <div><div className="text-sm font-medium text-slate-900 dark:text-white">Qo'lda test yaratish</div><div className="text-xs text-slate-500">Savollarni o'zingiz kiriting</div></div>
            </Link>
            <Link href="/admin/tests/create?tab=docx" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
              <span className="text-2xl">📂</span>
              <div><div className="text-sm font-medium text-slate-900 dark:text-white">Word fayldan import</div><div className="text-xs text-slate-500">.docx fayldan savollar</div></div>
            </Link>
            <Link href="/admin/groups" className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
              <span className="text-2xl">👥</span>
              <div><div className="text-sm font-medium text-slate-900 dark:text-white">Guruh boshqaruv</div><div className="text-xs text-slate-500">O'quvchi qo'shish, yuklab olish</div></div>
            </Link>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-slate-900 dark:text-white mb-4">Ma'lumot</h2>
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
            <div className="flex items-start gap-2"><span>🔵</span><span><b className="text-slate-800 dark:text-slate-200">Umumiy test:</b> testLogin + parol bilan ismsiz kirish mumkin</span></div>
            <div className="flex items-start gap-2"><span>🟢</span><span><b className="text-slate-800 dark:text-slate-200">Guruh testi:</b> faqat guruh o'quvchilari kirishi mumkin</span></div>
            <div className="flex items-start gap-2"><span>⬛</span><span><b className="text-slate-800 dark:text-slate-200">Test boshlash:</b> WebSocket orqali real-time boshlanadi</span></div>
            <div className="flex items-start gap-2"><span>📥</span><span><b className="text-slate-800 dark:text-slate-200">Credentials:</b> Guruh sahifasida CSV yuklab olish mumkin</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
