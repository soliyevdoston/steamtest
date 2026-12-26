'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { getStoredUser } from '@/lib/auth';
import {
  Clock, FileQuestion, ArrowRight, FileText,
  BarChart2, Award, Hash, ChevronRight, Trophy,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';

export default function StudentDashboard() {
  const router = useRouter();
  const [tests, setTests] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  const load = async () => {
    try {
      const [testsRes, resultsRes] = await Promise.all([
        api.get('/api/student/tests'),
        api.get('/api/student/results'),
      ]);
      setTests(testsRes.data);
      setResults(resultsRes.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { setUser(getStoredUser()); load(); }, []);

  useEffect(() => {
    const socket = getSocket();
    const handler = () => load();
    socket.on('testStarted', handler);
    socket.on('testStopped', handler);
    return () => { socket.off('testStarted', handler); socket.off('testStopped', handler); };
  }, []);

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Xayrli tong';
    if (h < 18) return 'Xayrli kun';
    return 'Xayrli kech';
  };

  const name = user?.fullName || user?.username || "O'quvchi";
  const totalDone = results.length;
  const avgScore = totalDone
    ? Math.round(results.reduce((s, r) => s + (r.percentage || 0), 0) / totalDone)
    : null;
  const bestScore = totalDone ? Math.max(...results.map((r) => r.percentage || 0)) : null;

  return (
    <div className="max-w-5xl space-y-5">

      {/* ── Welcome banner ── */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-6">
        <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-2xl bg-gradient-to-b from-indigo-500 to-violet-500" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="relative z-10 pl-4">
          <p className="text-sm text-[var(--color-fg-muted)] mb-0.5">{getGreeting()},</p>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-fg)]">{name}!</h1>
          <p className="mt-1.5 text-sm text-[var(--color-fg-muted)]">
            Bugun nimani o'rganasiz? Mavjud testlardan birini yechin.
          </p>
          {tests.length > 0 && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {tests.length} ta faol test mavjud
            </div>
          )}
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-3 gap-3">
        <StatCard
          label="Yechilgan"
          value={totalDone}
          icon={Hash}
          tone="slate"
          hint={totalDone === 0 ? 'Hali test yechilmagan' : undefined}
        />
        <StatCard
          label="O'rtacha"
          value={avgScore != null ? `${avgScore}%` : '—'}
          icon={BarChart2}
          tone={avgScore == null ? 'slate' : avgScore >= 60 ? 'emerald' : avgScore >= 40 ? 'amber' : 'rose'}
        />
        <StatCard
          label="Eng yaxshi"
          value={bestScore != null ? `${bestScore}%` : '—'}
          icon={Award}
          tone={bestScore == null ? 'slate' : 'emerald'}
        />
      </div>

      {/* ── Two-column section ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Mavjud testlar */}
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-[var(--color-fg)]">Mavjud testlar</h2>
              <p className="text-xs text-[var(--color-fg-muted)] mt-0.5">Sizga biriktirilgan testlar</p>
            </div>
            {tests.length > 0 && (
              <Badge variant="success" size="sm">{tests.length} ta</Badge>
            )}
          </div>

          {loading ? (
            <div className="space-y-2">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-[var(--color-bg-muted)] animate-pulse" />
              ))}
            </div>
          ) : tests.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Hozircha testlar yo'q"
              description="O'qituvchingiz test biriktirsa, shu yerda paydo bo'ladi."
              size="sm"
            />
          ) : (
            <div className="space-y-2">
              {tests.map((test) => (
                <div
                  key={test.id}
                  className="group flex items-center gap-3 rounded-xl border border-[var(--color-border)] p-3 hover:border-[var(--color-accent)] hover:bg-[var(--color-bg-subtle)] transition-all cursor-pointer"
                  onClick={() => router.push(`/test/${test.id}`)}
                >
                  <div className="h-9 w-9 rounded-lg bg-indigo-500/10 flex items-center justify-center shrink-0">
                    <FileText size={15} className="text-indigo-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-[var(--color-fg)] text-sm truncate">{test.title}</div>
                    <div className="flex items-center gap-2 text-xs text-[var(--color-fg-muted)] mt-0.5">
                      <span className="flex items-center gap-1"><Clock size={10} /> {test.duration} daq</span>
                      <span className="flex items-center gap-1"><FileQuestion size={10} /> {test.questionCount || '—'} savol</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <ArrowRight size={14} className="text-[var(--color-fg-muted)] group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* So'nggi natijalar */}
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-[var(--color-fg)]">So'nggi natija</h2>
              <p className="text-xs text-[var(--color-fg-muted)] mt-0.5">Oxirgi yechilgan testlar</p>
            </div>
            {results.length > 0 && (
              <Link
                href="/results"
                className="text-xs text-[var(--color-accent)] hover:underline flex items-center gap-0.5"
              >
                Hammasi <ChevronRight size={12} />
              </Link>
            )}
          </div>

          {loading ? (
            <div className="space-y-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-[var(--color-bg-muted)] animate-pulse" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="Hali natija yo'q"
              description="Birinchi testni yeching."
              size="sm"
            />
          ) : (
            <div className="space-y-2">
              {results.slice(0, 4).map((r) => {
                const pct = r.percentage || 0;
                return (
                  <Link key={r.id} href={`/results/${r.id}`} className="block">
                    <div className="flex items-center gap-3 rounded-xl border border-[var(--color-border)] p-3 hover:border-[var(--color-fg-subtle)] hover:bg-[var(--color-bg-subtle)] transition-all">
                      <div className={`h-9 w-9 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                        pct >= 60
                          ? 'bg-[var(--color-success-bg)] text-[var(--color-success)]'
                          : pct >= 40
                          ? 'bg-[var(--color-warning-bg)] text-[var(--color-warning)]'
                          : 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]'
                      }`}>
                        {pct}%
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-[var(--color-fg)] text-sm truncate">
                          {r.test?.title || '—'}
                        </div>
                        <div className="text-xs text-[var(--color-fg-muted)] mt-0.5">
                          {r.score} / {r.maxScore} ball
                        </div>
                      </div>
                      <ChevronRight size={14} className="text-[var(--color-fg-muted)] shrink-0" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
