'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import Link from 'next/link';
import { BarChart2, RefreshCw, Eye } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, IconButton } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';

export default function StudentResultsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/student/results').then(({ data }) => setResults(data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const requestRetake = async (testId) => {
    const message = prompt("Qayta yechish sababini kiriting (ixtiyoriy):");
    if (message === null) return;
    try {
      await api.post('/api/student/retake', { testId, message: message || '' });
      alert("So'rovingiz adminga yuborildi!");
    } catch (err) { alert(err.response?.data?.message || err.message); }
  };

  return (
    <div className="max-w-4xl">
      <PageHeader title="Mening natijalarim" description="Yechilgan testlar va balllar" />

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
              <div key={r.id} className="flex items-center gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 shadow-[var(--shadow-xs)]">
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
                  <Link href={`/student/results/${r.id}`}>
                    <Button variant="outline" size="sm"><Eye size={13} /> Ko'rish</Button>
                  </Link>
                  <Button variant="ghost" size="sm" onClick={() => requestRetake(r.testId)}>
                    <RefreshCw size={13} /> Qayta
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
