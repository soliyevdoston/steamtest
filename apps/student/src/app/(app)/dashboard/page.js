'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { getStoredUser } from '@/lib/auth';
import { Clock, FileQuestion, ArrowRight, FileText, BarChart2, Award, Hash } from 'lucide-react';
import { Card } from '@/components/ui/Card';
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
        api.get('/api/results'),
      ]);
      setTests(testsRes.data);
      setResults(resultsRes.data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    setUser(getStoredUser());
    load();
  }, []);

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
    ? Math.round(results.reduce((sum, r) => sum + (r.percentage || 0), 0) / totalDone)
    : 0;
  const bestScore = totalDone ? Math.max(...results.map((r) => r.percentage || 0)) : 0;

  return (
    <div className="max-w-4xl space-y-6">
      {/* Welcome banner */}
      <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 p-5 sm:p-6 text-white shadow-lg">
        <div className="text-sm opacity-80 mb-1">{getGreeting()},</div>
        <div className="text-2xl font-bold tracking-tight">{name}</div>
        <div className="mt-2 text-sm opacity-70">Bilimingizni testlar orqali sinab ko'ring</div>
        {tests.length > 0 && (
          <div className="mt-3 inline-flex items-center gap-1.5 bg-white/15 backdrop-blur rounded-full px-3 py-1 text-xs font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {tests.length} ta faol test mavjud
          </div>
        )}
      </div>

      {/* Stats — only show after first test */}
      {!loading && totalDone > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <StatCard label="Yechilgan" value={totalDone} icon={Hash} tone="slate" />
          <StatCard
            label="O'rtacha ball"
            value={`${avgScore}%`}
            icon={BarChart2}
            tone={avgScore >= 60 ? 'emerald' : avgScore >= 40 ? 'amber' : 'rose'}
          />
          <StatCard label="Eng yuqori" value={`${bestScore}%`} icon={Award} tone="emerald" />
        </div>
      )}

      {/* Active tests */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-[var(--color-fg)]">Faol testlar</h2>
          {tests.length > 0 && (
            <Badge variant="success" size="sm">{tests.length} ta</Badge>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] h-28 animate-pulse" />
            ))}
          </div>
        ) : tests.length === 0 ? (
          <Card>
            <EmptyState
              icon={FileText}
              title="Hozircha faol test yo'q"
              description="Admin test boshlagandan so'ng bu yerda paydo bo'ladi"
              size="lg"
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {tests.map((test) => (
              <Card key={test.id} interactive className="flex flex-col">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                      <Badge variant="success" size="xs">Faol</Badge>
                    </div>
                    <h3 className="font-semibold text-[var(--color-fg)] truncate">{test.title}</h3>
                    <div className="flex items-center gap-3 text-xs text-[var(--color-fg-muted)] mt-1">
                      <span className="flex items-center gap-1"><Clock size={11} /> {test.duration} daqiqa</span>
                      <span className="flex items-center gap-1"><FileQuestion size={11} /> {test.questionCount || '—'} savol</span>
                    </div>
                  </div>
                </div>
                <div className="mt-auto pt-3">
                  <Button
                    className="w-full"
                    onClick={() => router.push(`/test/${test.id}`)}
                  >
                    Testni boshlash <ArrowRight size={14} />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
