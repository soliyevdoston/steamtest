'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';
import { FileText, Users, BarChart2, RefreshCw, Play, Plus, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/api/tests'),
      api.get('/api/groups'),
      api.get('/api/retake?status=pending'),
    ]).then(([testsRes, groupsRes, retakeRes]) => {
      const tests = testsRes.data;
      const groups = groupsRes.data;
      setStats({
        tests: tests.length,
        activeTests: tests.filter((t) => t.isStarted).length,
        groups: groups.length,
        totalStudents: groups.reduce((s, g) => s + (g.studentCount || 0), 0),
        pendingRetake: retakeRes.data.length,
      });
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const QUICK_ACTIONS = [
    { href: '/admin/tests/create', icon: FileText, label: 'Qo\'lda test yaratish', desc: 'Savollarni o\'zingiz kiriting' },
    { href: '/admin/tests/create?tab=docx', icon: FileText, label: 'Word fayldan import', desc: '.docx fayldan savollar' },
    { href: '/admin/groups', icon: Users, label: 'Guruh boshqaruv', desc: 'O\'quvchi qo\'shish, yuklab olish' },
  ];

  return (
    <div className="max-w-6xl">
      <PageHeader
        title="Bosh sahifa"
        action={
          <Link href="/admin/tests/create">
            <Button size="sm"><Plus size={14} /> Yangi test</Button>
          </Link>
        }
      />

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 animate-pulse">
              <div className="h-3 bg-[var(--color-bg-muted)] rounded mb-3 w-2/3" />
              <div className="h-7 bg-[var(--color-bg-muted)] rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
          <Link href="/admin/tests">
            <StatCard label="Jami testlar" value={stats?.tests ?? 0} icon={FileText} tone="indigo" className="cursor-pointer h-full" />
          </Link>
          <Link href="/admin/tests">
            <StatCard label="Faol testlar" value={stats?.activeTests ?? 0} icon={Play} tone="emerald" className="cursor-pointer h-full" />
          </Link>
          <Link href="/admin/groups">
            <StatCard label="Guruhlar" value={stats?.groups ?? 0} icon={Users} tone="blue" className="cursor-pointer h-full" />
          </Link>
          <Link href="/admin/groups">
            <StatCard label="O'quvchilar" value={stats?.totalStudents ?? 0} icon={Users} tone="violet" className="cursor-pointer h-full" />
          </Link>
          <Link href="/admin/retake">
            <StatCard label="Qayta so'rovlar" value={stats?.pendingRetake ?? 0} icon={RefreshCw} tone="amber" className="cursor-pointer h-full" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-[15px]">Tezkor harakatlar</h3>
          </div>
          <div className="flex flex-col gap-1">
            {QUICK_ACTIONS.map((a) => {
              const Icon = a.icon;
              return (
                <Link
                  key={a.href}
                  href={a.href}
                  className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-[var(--color-bg-muted)]/70 transition-colors group"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-bg-muted)] text-[var(--color-fg-muted)] group-hover:text-[var(--color-accent)] transition-colors shrink-0">
                    <Icon size={15} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium text-[var(--color-fg)]">{a.label}</div>
                    <div className="text-xs text-[var(--color-fg-muted)]">{a.desc}</div>
                  </div>
                  <ArrowRight size={14} className="text-[var(--color-fg-subtle)] group-hover:translate-x-0.5 transition-transform" />
                </Link>
              );
            })}
          </div>
        </Card>

        <Card>
          <h3 className="font-semibold text-[15px] mb-3">Ma'lumot</h3>
          <div className="flex flex-col gap-2 text-[13px] text-[var(--color-fg-muted)]">
            <div className="flex gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--color-info)] mt-1.5 shrink-0" /><span><b className="text-[var(--color-fg)]">Umumiy test:</b> testLogin + parol bilan ismsiz kirish</span></div>
            <div className="flex gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--color-success)] mt-1.5 shrink-0" /><span><b className="text-[var(--color-fg)]">Guruh testi:</b> faqat guruh o'quvchilari</span></div>
            <div className="flex gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--color-fg-muted)] mt-1.5 shrink-0" /><span><b className="text-[var(--color-fg)]">Test boshlash:</b> WebSocket orqali real-time</span></div>
            <div className="flex gap-2"><span className="h-1.5 w-1.5 rounded-full bg-[var(--color-warning)] mt-1.5 shrink-0" /><span><b className="text-[var(--color-fg)]">Credentials:</b> Guruh sahifasida CSV yuklab olish</span></div>
          </div>
        </Card>
      </div>
    </div>
  );
}
