'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import {
  ChevronLeft, Users, TrendingUp, Award, CheckCircle2, XCircle,
  ArrowUpDown, AlertTriangle,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

function DifficultyBar({ pct }) {
  const color =
    pct >= 70 ? 'bg-[var(--color-danger)]'
    : pct >= 40 ? 'bg-[var(--color-warning)]'
    : 'bg-[var(--color-success)]';
  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="flex-1 h-2 rounded-full bg-[var(--color-border)]">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono w-9 text-right shrink-0">{pct}%</span>
    </div>
  );
}

function DifficultyLabel({ pct }) {
  if (pct >= 70) return <Badge variant="danger" size="xs">Qiyin</Badge>;
  if (pct >= 40) return <Badge variant="warning" size="xs">O'rta</Badge>;
  return <Badge variant="success" size="xs">Oson</Badge>;
}

export default function TestStatsPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState('difficulty'); // 'difficulty' | 'index'

  useEffect(() => {
    api.get(`/api/tests/${id}/stats`)
      .then(({ data: d }) => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const questions = data?.questions
    ? [...data.questions].sort((a, b) =>
        sortBy === 'difficulty' ? b.difficulty - a.difficulty : a.index - b.index
      )
    : [];

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/tests"
          className="flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] shadow-[var(--shadow-xs)] transition-colors"
        >
          <ChevronLeft size={16} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Test statistikasi</h1>
          {data?.title && (
            <p className="text-sm text-[var(--color-fg-muted)] mt-0.5">{data.title}</p>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-[var(--color-bg-muted)] animate-pulse" />
            ))}
          </div>
          <div className="h-64 rounded-xl bg-[var(--color-bg-muted)] animate-pulse" />
        </div>
      ) : !data ? (
        <Card><p className="text-center text-[var(--color-fg-muted)] py-8">Ma'lumot yuklanmadi</p></Card>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
            <Card className="flex items-center gap-4 p-4">
              <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center shrink-0">
                <Users size={18} className="text-indigo-500" />
              </div>
              <div>
                <div className="text-2xl font-bold">{data.totalAttempts}</div>
                <div className="text-xs text-[var(--color-fg-muted)] mt-0.5">Jami urinish</div>
              </div>
            </Card>

            <Card className="flex items-center gap-4 p-4">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0">
                <TrendingUp size={18} className="text-emerald-500" />
              </div>
              <div>
                <div className={cn(
                  'text-2xl font-bold',
                  data.avgScore >= 60 ? 'text-[var(--color-success)]'
                  : data.avgScore >= 40 ? 'text-[var(--color-warning)]'
                  : 'text-[var(--color-danger)]'
                )}>{data.avgScore}%</div>
                <div className="text-xs text-[var(--color-fg-muted)] mt-0.5">O'rtacha ball</div>
              </div>
            </Card>

            <Card className="flex items-center gap-4 p-4">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center shrink-0">
                <Award size={18} className="text-amber-500" />
              </div>
              <div>
                <div className={cn(
                  'text-2xl font-bold',
                  data.passRate >= 60 ? 'text-[var(--color-success)]'
                  : data.passRate >= 40 ? 'text-[var(--color-warning)]'
                  : 'text-[var(--color-danger)]'
                )}>{data.passRate}%</div>
                <div className="text-xs text-[var(--color-fg-muted)] mt-0.5">O'tish darajasi (60%+)</div>
              </div>
            </Card>
          </div>

          {/* Questions table */}
          {data.totalAttempts === 0 ? (
            <Card>
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <AlertTriangle size={32} className="text-[var(--color-fg-muted)]" />
                <p className="text-[var(--color-fg-muted)]">Bu test hali yechilmagan</p>
              </div>
            </Card>
          ) : (
            <Card padding="none" className="overflow-hidden">
              {/* Table header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)] bg-[var(--color-bg-subtle)]">
                <h2 className="font-semibold text-sm">Savollar qiyinlik darajasi</h2>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setSortBy(sortBy === 'difficulty' ? 'index' : 'difficulty')}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-[var(--color-fg-muted)] hover:bg-[var(--color-bg-muted)] transition-colors"
                  >
                    <ArrowUpDown size={12} />
                    {sortBy === 'difficulty' ? 'Qiyinlik bo\'yicha' : 'Tartib bo\'yicha'}
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[var(--color-border-subtle)]">
                {questions.map((q, i) => (
                  <div key={q.key} className="px-4 py-3 hover:bg-[var(--color-bg-subtle)] transition-colors">
                    {/* Question text */}
                    <div className="flex items-start gap-3 mb-3">
                      <span className="text-xs font-mono text-[var(--color-fg-subtle)] mt-0.5 w-6 shrink-0">
                        {sortBy === 'index' ? q.index : i + 1}.
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-[var(--color-fg)] leading-snug line-clamp-2">{q.text}</p>
                      </div>
                      <DifficultyLabel pct={q.difficulty} />
                    </div>

                    {/* Stats row */}
                    <div className="flex items-center gap-4 ml-9">
                      {/* Correct */}
                      <div className="flex items-center gap-1.5 text-xs text-[var(--color-success)]">
                        <CheckCircle2 size={12} />
                        <span className="font-medium">{q.correct}</span>
                        <span className="text-[var(--color-fg-muted)]">({q.correctPct}%)</span>
                      </div>

                      {/* Incorrect */}
                      <div className="flex items-center gap-1.5 text-xs text-[var(--color-danger)]">
                        <XCircle size={12} />
                        <span className="font-medium">{q.incorrect}</span>
                        <span className="text-[var(--color-fg-muted)]">({q.difficulty}%)</span>
                      </div>

                      <span className="text-xs text-[var(--color-fg-subtle)]">{q.total} ta urinish</span>

                      {/* Difficulty bar */}
                      <div className="flex-1 ml-2">
                        <DifficultyBar pct={q.difficulty} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Legend */}
              <div className="flex items-center gap-4 px-4 py-3 border-t border-[var(--color-border)] bg-[var(--color-bg-subtle)] text-xs text-[var(--color-fg-muted)]">
                <span className="font-medium">Qiyinlik darajasi:</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[var(--color-success)]" /> 0–39% — Oson</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[var(--color-warning)]" /> 40–69% — O'rta</span>
                <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[var(--color-danger)]" /> 70–100% — Qiyin</span>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
