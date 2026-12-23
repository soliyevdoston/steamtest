'use client';
import { useEffect, useState, useMemo } from 'react';
import api from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Hash, BarChart2, Award, Flame } from 'lucide-react';

const BADGES = [
  { id: 'first',   emoji: '🎯', name: 'Birinchi qadam',  desc: '1 ta test yechish',       test: (s) => s.solved >= 1  },
  { id: 'five',    emoji: '⭐', name: 'Beshlik',          desc: '5 ta test yechish',       test: (s) => s.solved >= 5  },
  { id: 'twenty',  emoji: '🏅', name: 'Faol o\'quvchi',  desc: '20 ta test yechish',      test: (s) => s.solved >= 20 },
  { id: 'high',    emoji: '🏆', name: 'A\'lo o\'quvchi', desc: '90%+ natija olish',       test: (s) => s.best >= 90   },
  { id: 'perfect', emoji: '💯', name: 'Mukammal',         desc: '100% natija olish',       test: (s) => s.best >= 100  },
  { id: 'streak3', emoji: '🔥', name: 'Streak 3',         desc: '3 kun ketma-ket yechish', test: (s) => s.streak >= 3  },
];

function computeStreak(list) {
  if (!list.length) return 0;
  const days = new Set();
  list.forEach((r) => {
    if (!r.createdAt) return;
    const d = new Date(r.createdAt);
    days.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
  });
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    if (days.has(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`)) streak++;
    else if (i > 0) break;
  }
  return streak;
}

export default function StudentStatsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/student/results')
      .then(({ data }) => setResults(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const solved = results.length;
    const pcts = results.map((r) => r.percentage ?? (r.maxScore ? Math.round((r.score / r.maxScore) * 100) : 0));
    const avg = solved ? Math.round(pcts.reduce((a, b) => a + b, 0) / solved) : 0;
    const best = solved ? Math.max(...pcts) : 0;
    const streak = computeStreak(results);
    const sorted = [...results].sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    const bars = sorted.slice(-14).map((r) => ({ pct: r.percentage ?? 0 }));
    return { solved, avg, best, streak, bars };
  }, [results]);

  return (
    <div className="max-w-4xl">
      <PageHeader title="Statistika" description="Sizning o'sishingiz va yutuqlaringiz" />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <StatCard label="Yechilgan" value={loading ? '…' : stats.solved} icon={Hash} tone="slate" />
        <StatCard
          label="O'rtacha"
          value={loading ? '…' : stats.solved ? `${stats.avg}%` : '—'}
          icon={BarChart2}
          tone={stats.avg >= 60 ? 'emerald' : stats.avg >= 40 ? 'amber' : 'rose'}
        />
        <StatCard
          label="Eng yaxshi"
          value={loading ? '…' : stats.solved ? `${stats.best}%` : '—'}
          icon={Award}
          tone={stats.solved ? 'emerald' : 'slate'}
        />
        <StatCard
          label="Streak"
          value={loading ? '…' : `${stats.streak} kun`}
          icon={Flame}
          tone={stats.streak >= 3 ? 'amber' : 'slate'}
          hint={stats.streak > 0 ? 'Davom ettiring!' : undefined}
        />
      </div>

      {/* Bar chart */}
      <Card className="mb-5">
        <h3 className="font-semibold mb-4 text-sm">Oxirgi 14 ta natija</h3>
        {loading ? (
          <div className="h-32 rounded-lg bg-[var(--color-bg-muted)] animate-pulse" />
        ) : stats.bars.length === 0 ? (
          <p className="text-sm text-[var(--color-fg-muted)] py-4 text-center">Hali natija yo'q</p>
        ) : (
          <div className="flex items-end gap-1.5 h-32">
            {stats.bars.map((b, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                <div
                  className={`w-full rounded-t transition-all ${
                    b.pct >= 60 ? 'bg-[var(--color-success)]' : b.pct >= 40 ? 'bg-[var(--color-warning)]' : 'bg-[var(--color-danger)]'
                  } opacity-80 group-hover:opacity-100`}
                  style={{ height: `${Math.max(6, b.pct)}%` }}
                />
                <div className="absolute -top-7 px-1.5 py-0.5 text-[10px] rounded bg-[var(--color-fg)] text-[var(--color-bg)] opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-10">
                  {b.pct}%
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Badges */}
      <h3 className="font-semibold mb-3 text-sm">Medallar</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {BADGES.map((b) => {
          const earned = !loading && b.test(stats);
          return (
            <div
              key={b.id}
              className={`rounded-xl border p-4 text-center transition-all ${
                earned
                  ? 'border-[var(--color-fg-subtle)] bg-[var(--color-bg)] shadow-[var(--shadow-sm)]'
                  : 'border-[var(--color-border)] bg-[var(--color-bg-subtle)] opacity-40'
              }`}
            >
              <div className="text-2xl mb-2">{earned ? b.emoji : '🔒'}</div>
              <div className="font-medium text-xs leading-tight">{b.name}</div>
              <div className="text-[10px] text-[var(--color-fg-muted)] mt-1 leading-tight">{b.desc}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
