'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';
import { Eye, Trash2, BarChart2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, IconButton } from '@/components/ui/Button';
import { Select } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';

function ResultsContent() {
  const searchParams = useSearchParams();
  const initTestId = searchParams.get('testId') || '';

  const [tests, setTests] = useState([]);
  const [results, setResults] = useState([]);
  const [selectedTest, setSelectedTest] = useState(initTestId);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/api/tests').then(({ data }) => setTests(data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedTest) { setResults([]); return; }
    setLoading(true);
    api.get(`/api/tests/${selectedTest}/results`)
      .then(({ data }) => setResults(data))
      .catch(() => setResults([]))
      .finally(() => setLoading(false));
  }, [selectedTest]);

  const deleteResult = async (resultId) => {
    if (!confirm('Bu natijani o\'chirishga ishonchingiz komilmi?')) return;
    try { await api.delete(`/api/tests/results/${resultId}`); setResults((prev) => prev.filter((r) => r.id !== resultId)); }
    catch (err) { alert(err.message); }
  };

  const filtered = results.filter((r) => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return (r.studentName || r.student?.fullName || '').toLowerCase().includes(s) ||
      (r.student?.username || '').toLowerCase().includes(s);
  });

  const avg = results.length ? Math.round(results.reduce((s, r) => s + (r.percentage || 0), 0) / results.length) : 0;

  return (
    <div className="max-w-6xl">
      <PageHeader title="Natijalar" description="Test natijalari va statistikasi" />

      <Card className="mb-5">
        <label className="text-[12px] font-medium text-[var(--color-fg)] block mb-1.5">Test tanlang</label>
        <Select className="max-w-md" value={selectedTest} onChange={(e) => setSelectedTest(e.target.value)}>
          <option value="">— Test tanlang —</option>
          {tests.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </Select>
      </Card>

      {selectedTest && (
        <>
          {results.length > 0 && (
            <div className="grid grid-cols-3 gap-3 mb-5">
              <StatCard label="Jami natija" value={results.length} tone="slate" />
              <StatCard label="O'rtacha ball" value={`${avg}%`} tone="indigo" />
              <StatCard label="O'tganlar (≥60%)" value={results.filter((r) => (r.percentage || 0) >= 60).length} tone="emerald" />
            </div>
          )}

          <div className="mb-4 max-w-xs">
            <input
              className="h-9 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"
              placeholder="O'quvchi nomi bo'yicha..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <Card padding="lg">
              <div className="text-center text-[var(--color-fg-muted)]">Yuklanmoqda...</div>
            </Card>
          ) : filtered.length === 0 ? (
            <Card>
              <EmptyState
                icon={BarChart2}
                title={search ? 'Topilmadi' : 'Bu test uchun hali natija yo\'q'}
                size="md"
              />
            </Card>
          ) : (
            <Card padding="none" className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-subtle)]">
                      <th className="text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-fg-muted)]">#</th>
                      <th className="text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-fg-muted)]">O'quvchi</th>
                      <th className="text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-fg-muted)]">Ball</th>
                      <th className="text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-fg-muted)]">Foiz</th>
                      <th className="text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-fg-muted)]">Vaqt</th>
                      <th className="text-left px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-fg-muted)]">Sana</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-subtle)]">
                    {filtered.map((r, i) => {
                      const name = r.studentName || r.student?.fullName || 'Noma\'lum';
                      const pct = r.percentage || 0;
                      return (
                        <tr key={r.id} className="hover:bg-[var(--color-bg-subtle)] transition-colors">
                          <td className="px-4 py-3 text-[var(--color-fg-muted)]">{i + 1}</td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-[var(--color-fg)]">{name}</div>
                            {r.student?.username && <div className="text-xs text-[var(--color-fg-muted)] font-mono">{r.student.username}</div>}
                          </td>
                          <td className="px-4 py-3 font-medium text-[var(--color-fg)]">{r.score || 0} / {r.maxScore || '—'}</td>
                          <td className="px-4 py-3">
                            <Badge variant={pct >= 60 ? 'success' : pct >= 40 ? 'warning' : 'danger'}>{pct}%</Badge>
                          </td>
                          <td className="px-4 py-3 text-[var(--color-fg-muted)]">
                            {r.timeTaken ? `${Math.floor(r.timeTaken / 60)}:${String(r.timeTaken % 60).padStart(2, '0')}` : '—'}
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--color-fg-muted)]">
                            {r.createdAt ? new Date(r.createdAt).toLocaleString('uz-UZ') : '—'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <Link href={`/admin/results/${r.id}`}>
                                <IconButton variant="ghost" size="xs" title="Batafsil"><Eye size={12} /></IconButton>
                              </Link>
                              <IconButton variant="ghost" size="xs" onClick={() => deleteResult(r.id)} className="hover:text-[var(--color-danger)]" title="O'chirish">
                                <Trash2 size={12} />
                              </IconButton>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </>
      )}

      {!selectedTest && (
        <Card>
          <EmptyState
            icon={BarChart2}
            title="Natijalarni ko'rish uchun test tanlang"
            size="lg"
          />
        </Card>
      )}
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64 text-[var(--color-fg-muted)]">Yuklanmoqda...</div>}>
      <ResultsContent />
    </Suspense>
  );
}
