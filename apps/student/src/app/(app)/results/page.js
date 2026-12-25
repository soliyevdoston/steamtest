'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import Link from 'next/link';
import { BarChart2, RefreshCw, Eye, X, CheckCircle2, Hash, Award } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';

function RetakeModal({ test, testId, onClose, onSubmit }) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      await onSubmit(testId, message);
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || "Xatolik yuz berdi");
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] shadow-[var(--shadow-xl)] p-5 animate-fade-in">
        {done ? (
          <div className="text-center py-4">
            <div className="flex justify-center mb-3 text-[var(--color-success)]">
              <CheckCircle2 size={48} />
            </div>
            <div className="font-semibold text-[var(--color-fg)] mb-1">So'rov yuborildi!</div>
            <div className="text-sm text-[var(--color-fg-muted)] mb-4">Admin ko'rib chiqadi va ruxsat bersa qayta yecha olasiz.</div>
            <Button variant="outline" onClick={onClose}>Yopish</Button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-[var(--color-fg)]">Qayta yechish so'rovi</h3>
              <button
                onClick={onClose}
                className="p-1.5 rounded-md text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-bg-muted)]"
              >
                <X size={15} />
              </button>
            </div>
            {test?.title && (
              <div className="text-sm text-[var(--color-fg-muted)] mb-3">
                Test: <span className="text-[var(--color-fg)] font-medium">{test.title}</span>
              </div>
            )}
            <textarea
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-3 py-2 text-sm text-[var(--color-fg)] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] mb-1"
              rows={3}
              placeholder="Sabab (ixtiyoriy)"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            {error && <div className="text-xs text-[var(--color-danger)] mb-3">{error}</div>}
            <div className="flex gap-2 justify-end mt-3">
              <Button variant="outline" onClick={onClose} disabled={loading}>Bekor</Button>
              <Button onClick={handleSubmit} disabled={loading}>
                {loading ? 'Yuborilmoqda...' : 'Yuborish'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function StudentResultsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [retakeTarget, setRetakeTarget] = useState(null);

  useEffect(() => {
    api.get('/api/student/results').then(({ data }) => setResults(data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleRetakeSubmit = async (testId, message) => {
    await api.post('/api/student/retake', { testId, message: message || '' });
  };

  const totalDone = results.length;
  const avgScore = totalDone
    ? Math.round(results.reduce((sum, r) => sum + (r.percentage || 0), 0) / totalDone)
    : 0;
  const bestScore = totalDone ? Math.max(...results.map((r) => r.percentage || 0)) : 0;

  return (
    <div className="max-w-4xl">
      <PageHeader title="Mening natijalarim" description="Yechilgan testlar va balllar" />

      {!loading && totalDone > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-5">
          <StatCard label="Jami testlar" value={totalDone} icon={Hash} tone="slate" />
          <StatCard
            label="O'rtacha ball"
            value={`${avgScore}%`}
            icon={BarChart2}
            tone={avgScore >= 60 ? 'emerald' : avgScore >= 40 ? 'amber' : 'rose'}
          />
          <StatCard label="Eng yuqori" value={`${bestScore}%`} icon={Award} tone="emerald" />
        </div>
      )}

      {loading ? (
        <div className="flex flex-col gap-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] h-16 animate-pulse" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <Card>
          <EmptyState
            icon={BarChart2}
            title="Hali test yechilmagan"
            description="Faol testlarni yechib natijalarni shu yerda ko'ring"
            size="lg"
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-2">
          {results.map((r) => {
            const pct = r.percentage || 0;
            const variant = pct >= 60 ? 'success' : pct >= 40 ? 'warning' : 'danger';
            return (
              <div
                key={r.id}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 shadow-[var(--shadow-xs)]"
              >
                <div className="flex items-center gap-4">
                  <div className={`h-11 w-11 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                    pct >= 60 ? 'bg-[var(--color-success-bg)] text-[var(--color-success)]'
                    : pct >= 40 ? 'bg-[var(--color-warning-bg)] text-[var(--color-warning)]'
                    : 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]'
                  }`}>
                    {pct}%
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-[var(--color-fg)] truncate">{r.test?.title || '—'}</div>
                    <div className="text-xs text-[var(--color-fg-muted)] mt-0.5 flex items-center gap-2">
                      <Badge variant={variant} size="xs">{r.score} / {r.maxScore} ball</Badge>
                      <span>{r.createdAt ? new Date(r.createdAt).toLocaleDateString('uz-UZ') : ''}</span>
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <Link href={`/results/${r.id}`}>
                      <Button variant="outline" size="sm"><Eye size={13} /> Ko'rish</Button>
                    </Link>
                    <Button variant="ghost" size="sm" onClick={() => setRetakeTarget(r)}>
                      <RefreshCw size={13} /> Qayta
                    </Button>
                  </div>
                </div>
                <div className="mt-3 h-1.5 rounded-full bg-[var(--color-border)]">
                  <div
                    className={`h-full rounded-full transition-all ${
                      pct >= 60 ? 'bg-[var(--color-success)]'
                      : pct >= 40 ? 'bg-[var(--color-warning)]'
                      : 'bg-[var(--color-danger)]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {retakeTarget && (
        <RetakeModal
          test={retakeTarget.test}
          testId={retakeTarget.testId}
          onClose={() => setRetakeTarget(null)}
          onSubmit={handleRetakeSubmit}
        />
      )}
    </div>
  );
}
