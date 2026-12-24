'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { startProctoring, stopProctoring } from '@/lib/proctoring';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import { Loader2, Trophy, Frown, CheckCircle2, XCircle, Timer } from 'lucide-react';

const imgSrc = (url) => url?.replace(/^http:\/\//i, 'https://') || '';

export default function StudentTestPage() {
  const { id } = useParams();
  const router = useRouter();
  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(null);
  const [phase, setPhase] = useState('loading');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    api.get(`/api/student/tests/${id}`)
      .then(({ data }) => {
        setSessionId(data.sessionId);
        setTest(data);
        setQuestions(data.questions || []);
        setTimeLeft((data.duration || 30) * 60);
        setPhase('taking');
        startProctoring(() => handleSubmit(true));
      })
      .catch((err) => { setError(err.response?.data?.message || 'Test yuklanmadi'); setPhase('loading'); });

    return () => { stopProctoring(); if (timerRef.current) clearInterval(timerRef.current); };
  }, [id]);

  useEffect(() => {
    if (phase !== 'taking' || timeLeft === null) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) { clearInterval(timerRef.current); handleSubmit(false); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [phase]);

  const handleSubmit = useCallback(async (forced = false) => {
    if (phase === 'submitting' || phase === 'done') return;
    setPhase('submitting');
    stopProctoring();
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      const convertedAnswers = Object.entries(answers).map(([qIdx, optIdx]) => ({
        questionId: Number(questions[Number(qIdx)]?.id ?? 0),
        optionIndex: Number(optIdx),
      })).filter((a) => a.questionId > 0);
      const { data } = await api.post(`/api/student/tests/${id}/submit`, { sessionId, answers: convertedAnswers });
      setResult(data);
      setPhase('done');
    } catch (err) {
      setError(err.response?.data?.message || 'Xatolik yuz berdi');
      setPhase('taking');
    }
  }, [phase, id, answers, questions, sessionId]);

  const selectAnswer = (qIdx, optIdx) => {
    if (phase !== 'taking') return;
    setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (phase === 'loading') return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg-subtle)]">
      {error
        ? <div className="text-[var(--color-danger)] text-center flex flex-col items-center gap-3">
            <XCircle size={48} />
            {error}
          </div>
        : <div className="text-[var(--color-fg-muted)] flex items-center gap-2">
            <Loader2 size={20} className="animate-spin" /> Yuklanmoqda...
          </div>
      }
    </div>
  );

  if (phase === 'done' && result) {
    const pct = result.percentage || 0;
    const passed = pct >= 60;
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--color-bg-subtle)]">
        <Card className="w-full max-w-sm text-center" padding="lg">
          <div className="flex justify-center mb-4">
            {passed
              ? <Trophy size={52} className="text-amber-500" />
              : <Frown size={52} className="text-[var(--color-danger)]" />}
          </div>
          <h2 className="text-2xl font-bold tracking-tight mb-2">Test yakunlandi!</h2>
          <div className={cn('text-5xl font-bold my-4', passed ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]')}>
            {pct}%
          </div>
          <div className="text-[var(--color-fg-muted)] mb-6">{result.score} / {result.maxScore} ball</div>
          <Badge variant={passed ? 'success' : 'danger'} size="md">
            {passed
              ? <><CheckCircle2 size={12} className="inline mr-1" />O'tdingiz!</>
              : <><XCircle size={12} className="inline mr-1" />O'ta olmadingiz</>}
          </Badge>
          <Button className="w-full mt-6" onClick={() => router.push('/results')}>
            Natijalarni ko'rish
          </Button>
        </Card>
      </div>
    );
  }

  if (phase === 'submitting') return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg-subtle)]">
      <div className="text-[var(--color-fg-muted)] text-center flex flex-col items-center gap-3">
        <Loader2 size={36} className="animate-spin text-[var(--color-accent)]" />
        Topshirilmoqda...
      </div>
    </div>
  );

  if (!questions.length) return null;
  const q = questions[current];
  const answered = Object.keys(answers).length;
  const pct = Math.round((answered / questions.length) * 100);
  const isLow = timeLeft !== null && timeLeft < 60;

  return (
    <div className="min-h-screen bg-[var(--color-bg-subtle)] flex flex-col">
      <div className="bg-zinc-950 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="text-sm font-medium truncate max-w-xs">{test?.title}</div>
        <div className={cn('font-mono font-bold text-lg flex items-center gap-1.5', isLow ? 'text-red-400 animate-pulse' : 'text-white')}>
          <Timer size={16} /> {timeLeft !== null ? formatTime(timeLeft) : '--:--'}
        </div>
      </div>

      <div className="bg-zinc-800 h-1.5">
        <div className="bg-[var(--color-accent)] h-full transition-all" style={{ width: `${pct}%` }} />
      </div>

      <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-[var(--color-fg-muted)]">{current + 1} / {questions.length}</span>
          <span className="text-sm text-[var(--color-fg-muted)]">{answered} ta javob berildi</span>
        </div>

        <Card className="mb-4">
          <p className="text-[var(--color-fg)] font-medium text-base">{q.text}</p>
          {q.imageUrl && <img src={imgSrc(q.imageUrl)} alt="" className="mt-3 rounded-lg max-h-48 object-contain" />}
        </Card>

        <div className="flex flex-col gap-2.5 mb-6">
          {(q.options || []).map((opt, oi) => {
            const selected = answers[current] === oi;
            return (
              <button
                key={oi}
                onClick={() => selectAnswer(current, oi)}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 text-left transition-all',
                  selected
                    ? 'border-[var(--color-accent)] bg-zinc-100'
                    : 'border-[var(--color-border)] hover:border-[var(--color-accent)] bg-[var(--color-bg)]'
                )}
              >
                <span className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0',
                  selected ? 'bg-[var(--color-accent)] text-white' : 'bg-[var(--color-bg-muted)] text-[var(--color-fg-muted)]'
                )}>
                  {String.fromCharCode(65 + oi)}
                </span>
                <span className={cn(
                  'text-sm flex flex-col gap-1',
                  selected ? 'text-[var(--color-accent)] font-medium' : 'text-[var(--color-fg)]'
                )}>
                  {opt.text}
                  {opt.imageUrl && <img src={imgSrc(opt.imageUrl)} alt="" className="rounded max-h-32 object-contain" />}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex gap-3">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => setCurrent((c) => Math.max(0, c - 1))}
            disabled={current === 0}
          >
            ← Oldingi
          </Button>
          {current < questions.length - 1 ? (
            <Button className="flex-1" onClick={() => setCurrent((c) => c + 1)}>
              Keyingi →
            </Button>
          ) : (
            <Button
              variant="success"
              className="flex-1"
              onClick={() => {
                const unanswered = questions.length - answered;
                if (unanswered > 0 && !confirm(`${unanswered} ta savol javobsiz qoldi. Baribir topshirish?`)) return;
                handleSubmit(false);
              }}
            >
              <CheckCircle2 size={15} className="inline mr-1" /> Topshirish
            </Button>
          )}
        </div>

        <div className="mt-6">
          <div className="text-xs text-[var(--color-fg-subtle)] mb-2">Savollar</div>
          <div className="flex flex-wrap gap-1.5">
            {questions.map((_, qi) => (
              <button
                key={qi}
                onClick={() => setCurrent(qi)}
                className={cn(
                  'w-8 h-8 rounded text-xs font-medium transition-colors',
                  qi === current
                    ? 'bg-[var(--color-accent)] text-white'
                    : answers[qi] !== undefined
                    ? 'bg-zinc-100 text-[var(--color-accent)]'
                    : 'bg-[var(--color-bg-muted)] text-[var(--color-fg-muted)]'
                )}
              >
                {qi + 1}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
