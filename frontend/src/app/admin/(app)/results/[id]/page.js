'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';
import { ChevronLeft, Check, X, Timer } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Field, Input } from '@/components/ui/Input';
import { cn } from '@/lib/utils';

export default function ResultDetailPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    api.get(`/api/tests/results/${id}`)
      .then(({ data }) => { setResult(data); setNote(data.note || ''); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const saveNote = async () => {
    setSavingNote(true);
    try { await api.patch(`/api/tests/results/${id}/note`, { note }); }
    catch (err) { alert(err.message); }
    setSavingNote(false);
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-[var(--color-fg-muted)]">Yuklanmoqda...</div>
  );
  if (!result) return (
    <div className="text-center py-16 text-[var(--color-danger)]">Natija topilmadi</div>
  );

  const pct = result.percentage || 0;
  const name = result.studentName || result.student?.fullName || "Noma'lum";
  const answers = result.answers || [];

  return (
    <div className="max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href={`/admin/results?testId=${result.testId}`}
          className="flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] shadow-[var(--shadow-xs)] transition-colors"
        >
          <ChevronLeft size={16} />
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Natija tahlili</h1>
      </div>

      <Card className="mb-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Avatar name={name} size="md" />
            <div>
              <div className="font-semibold text-[var(--color-fg)]">{name}</div>
              {result.student?.username && (
                <code className="text-xs text-[var(--color-fg-muted)] bg-[var(--color-bg-muted)] px-1.5 py-0.5 rounded">
                  @{result.student.username}
                </code>
              )}
              <div className="text-[13px] text-[var(--color-fg-muted)] mt-0.5">
                Test: <span className="font-medium text-[var(--color-fg)]">{result.test?.title || '—'}</span>
              </div>
              <div className="text-xs text-[var(--color-fg-subtle)] mt-0.5">
                {result.createdAt ? new Date(result.createdAt).toLocaleString('uz-UZ') : ''}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className={cn(
              'text-5xl font-bold tracking-tight',
              pct >= 60 ? 'text-[var(--color-success)]' : pct >= 40 ? 'text-[var(--color-warning)]' : 'text-[var(--color-danger)]'
            )}>{pct}%</div>
            <div className="text-[var(--color-fg-muted)] text-sm mt-1">{result.score} / {result.maxScore} ball</div>
            {result.timeTaken && (
              <div className="text-xs text-[var(--color-fg-subtle)] mt-0.5">
                <Timer size={12} className="inline mr-1" />{Math.floor(result.timeTaken / 60)}:{String(result.timeTaken % 60).padStart(2, '0')}
              </div>
            )}
          </div>
        </div>
      </Card>

      <Card className="mb-6">
        <Field label="Izoh (admin)">
          <div className="flex gap-3">
            <Input
              className="flex-1"
              placeholder="O'quvchi haqida izoh..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Button variant="secondary" onClick={saveNote} loading={savingNote}>Saqlash</Button>
          </div>
        </Field>
      </Card>

      {answers.length > 0 && (
        <div className="flex flex-col gap-3">
          <h2 className="font-semibold text-[var(--color-fg)]">Javoblar ({answers.length} ta savol)</h2>
          {answers.map((a, i) => (
            <Card
              key={i}
              padding="sm"
              className={cn('border-l-4', a.isCorrect ? 'border-l-[var(--color-success)]' : 'border-l-[var(--color-danger)]')}
            >
              <div className="flex items-start justify-between gap-2 mb-2 px-1">
                <div className="font-medium text-[var(--color-fg)] text-[13px]">{i + 1}. {a.questionText}</div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={a.isCorrect ? 'success' : 'danger'} dot>
                    {a.isCorrect ? 'To\'g\'ri' : 'Noto\'g\'ri'}
                  </Badge>
                  <span className="text-xs text-[var(--color-fg-muted)]">{a.points || 0} ball</span>
                </div>
              </div>
              <div className="flex flex-col gap-1 mt-2">
                {(a.options || []).map((opt, oi) => {
                  const wasChosen = a.chosenIndex === oi;
                  const isRight = opt.isCorrect;
                  return (
                    <div
                      key={oi}
                      className={cn(
                        'flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px]',
                        isRight ? 'bg-[var(--color-success-bg)] text-[var(--color-success)]'
                          : wasChosen ? 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]'
                          : 'text-[var(--color-fg-muted)]'
                      )}
                    >
                      <span className="w-5 text-xs text-[var(--color-fg-subtle)] shrink-0">
                        {String.fromCharCode(65 + oi)})
                      </span>
                      <span className="flex-1">{opt.text}</span>
                      {wasChosen && !isRight && <span className="text-xs"><X size={12} /></span>}
                      {isRight && <span className="text-xs"><Check size={12} /></span>}
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
