'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';
import { ChevronLeft, Check, X, Timer, FileText, ChevronDown, ChevronUp, Download } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

export default function StudentResultDetailPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [solutionOpen, setSolutionOpen] = useState(false);

  useEffect(() => {
    api.get(`/api/student/results/${id}`).then(({ data }) => setResult(data)).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-[var(--color-fg-muted)]">Yuklanmoqda...</div>
  );
  if (!result) return (
    <div className="text-center py-16 text-[var(--color-danger)]">Natija topilmadi</div>
  );

  const pct = result.percentage || 0;
  const answers = result.answers || [];
  const showAnswers = result.test?.showAnswersToStudent;
  const solutionUrl = result.test?.solutionFileUrl ? result.test.solutionFileUrl.replace(/^http:\/\//i, 'https://') : null;
  const isPdf = solutionUrl?.toLowerCase().endsWith('.pdf');

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/results"
          className="flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] shadow-[var(--shadow-xs)] transition-colors"
        >
          <ChevronLeft size={16} />
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Natija</h1>
      </div>

      <Card className="mb-5 text-center">
        <div className={cn(
          'text-6xl font-bold mb-2 tracking-tight',
          pct >= 60 ? 'text-[var(--color-success)]' : pct >= 40 ? 'text-[var(--color-warning)]' : 'text-[var(--color-danger)]'
        )}>{pct}%</div>
        <div className="text-[var(--color-fg-muted)] text-lg mb-1">{result.score} / {result.maxScore} ball</div>
        <div className="font-medium text-[var(--color-fg)]">{result.test?.title}</div>
        {result.timeTaken && (
          <div className="text-[var(--color-fg-subtle)] text-sm mt-1">
            <Timer size={12} className="inline mr-1" />{Math.floor(result.timeTaken / 60)}:{String(result.timeTaken % 60).padStart(2, '0')}
          </div>
        )}
        {result.note && (
          <div className="mt-3 bg-[var(--color-info-bg)] rounded-lg px-4 py-2 text-sm text-[var(--color-info)]">
            {result.note}
          </div>
        )}
        <div className="mt-4">
          <Badge variant={pct >= 60 ? 'success' : 'danger'} size="md">
            {pct >= 60 ? 'O\'tdingiz!' : 'O\'ta olmadingiz'}
          </Badge>
        </div>
      </Card>

      <Card className="mb-5">
        <button
          type="button"
          onClick={() => solutionUrl && setSolutionOpen((v) => !v)}
          className={cn('flex items-center gap-2 w-full text-left', !solutionUrl && 'cursor-default')}
        >
          <FileText size={16} className={cn(solutionUrl ? (isPdf ? 'text-red-500' : 'text-blue-500') : 'text-[var(--color-fg-muted)]')} />
          <span className="font-semibold flex-1">Test yechimlari</span>
          {solutionUrl ? (
            solutionOpen ? <ChevronUp size={16} className="text-[var(--color-fg-muted)]" /> : <ChevronDown size={16} className="text-[var(--color-fg-muted)]" />
          ) : null}
        </button>
        {solutionUrl ? (
          solutionOpen && (
            <div className="mt-4">
              {isPdf ? (
                <div className="flex flex-col gap-2">
                  <iframe
                    src={`https://docs.google.com/viewer?url=${encodeURIComponent(solutionUrl)}&embedded=true`}
                    className="w-full rounded-lg border border-[var(--color-border)]"
                    style={{ height: '75vh', minHeight: 400 }}
                    title="Yechim"
                  />
                  <a
                    href={solutionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-3 py-2 bg-[var(--color-bg-subtle)] border border-[var(--color-border)] rounded-lg text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] transition-colors text-xs"
                  >
                    <Download size={13} />
                    PDF yuklab olish yoki yangi oynada ochish
                  </a>
                </div>
              ) : (
                <a
                  href={solutionUrl}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors text-sm font-medium"
                >
                  <Download size={16} />
                  Yechim hujjatini yuklab olish (.{solutionUrl.split('.').pop()})
                </a>
              )}
            </div>
          )
        ) : (
          <p className="mt-2 text-sm text-[var(--color-fg-muted)]">Yechim hujjati yuklanmagan</p>
        )}
      </Card>

      {showAnswers && answers.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h2 className="font-semibold text-[var(--color-fg)]">Javoblar tahlili</h2>
          {answers.map((a, i) => (
            <Card
              key={i}
              padding="sm"
              className={cn('border-l-4', a.isCorrect ? 'border-l-[var(--color-success)]' : 'border-l-[var(--color-danger)]')}
            >
              <div className="flex items-start gap-2 mb-2 px-1">
                <Badge variant={a.isCorrect ? 'success' : 'danger'} size="xs" className="shrink-0 mt-0.5">
                  {a.isCorrect ? <Check size={10} /> : <X size={10} />}
                </Badge>
                <span className="text-[13px] font-medium text-[var(--color-fg)]">{i + 1}. {a.questionText}</span>
              </div>
              <div className="flex flex-col gap-1 mt-1">
                {(a.options || []).map((opt, oi) => {
                  const wasChosen = a.chosenIndex === oi;
                  const isRight = opt.isCorrect;
                  return (
                    <div
                      key={oi}
                      className={cn(
                        'flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px]',
                        isRight ? 'bg-[var(--color-success-bg)] text-[var(--color-success)] font-medium'
                          : wasChosen ? 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]'
                          : 'text-[var(--color-fg-muted)]'
                      )}
                    >
                      <span className="text-xs text-[var(--color-fg-subtle)] w-4 shrink-0">
                        {String.fromCharCode(65 + oi)})
                      </span>
                      <span className="flex-1">{opt.text}</span>
                      {wasChosen && !isRight && <span className="text-xs ml-auto opacity-70">← siz</span>}
                      {isRight && <Check size={12} className="ml-auto shrink-0" />}
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      ) : !showAnswers && answers.length > 0 ? (
        <Card className="text-center">
          <p className="text-[var(--color-fg-muted)] text-sm py-4">Javoblar ko'rsatilmaydi</p>
        </Card>
      ) : null}
    </div>
  );
}
