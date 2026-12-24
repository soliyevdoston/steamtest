'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { startProctoring, stopProctoring } from '@/lib/proctoring';
import Link from 'next/link';
import { AuthCard } from '@/components/auth/AuthCard';
import { Button } from '@/components/ui/Button';
import { Field, Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import { Check, X, Loader2, Trophy, Frown, CheckCircle2, XCircle, Timer } from 'lucide-react';

const imgSrc = (url) => url?.replace(/^http:\/\//i, 'https://') || '';

export default function TakeTestPage() {
  const router = useRouter();

  const [testLogin, setTestLogin] = useState('');
  const [testPassword, setTestPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [phase, setPhase] = useState('login');
  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(null);
  const [result, setResult] = useState(null);
  const timerRef = useRef(null);
  const sessionRef = useRef(null);

  useEffect(() => () => { stopProctoring(); if (timerRef.current) clearInterval(timerRef.current); }, []);

  useEffect(() => {
    if (phase !== 'taking' || timeLeft === null) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) { clearInterval(timerRef.current); submitTest(false); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [phase]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true); setLoginError('');
    try {
      const { data } = await api.post('/api/student/public-test-login', { testLogin, testPassword, fullName: fullName.trim() });
      sessionRef.current = data.sessionId;
      setTest({ title: data.title, duration: data.duration });
      setQuestions(data.questions || []);
      setTimeLeft((data.duration || 30) * 60);
      setPhase('taking');
      startProctoring(() => submitTest(true));
    } catch (err) {
      setLoginError(err.response?.data?.message || err.message || "Login yoki parol noto'g'ri");
    }
    setLoginLoading(false);
  };

  const submitTest = useCallback(async (forced = false) => {
    if (phase === 'submitting' || phase === 'done') return;
    setPhase('submitting');
    stopProctoring();
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      const convertedAnswers = Object.entries(answers).map(([qIdx, optIdx]) => ({
        questionId: Number(questions[Number(qIdx)]?.id ?? 0),
        optionIndex: Number(optIdx),
      })).filter((a) => a.questionId > 0);
      const { data } = await api.post('/api/student/public-test-submit', {
        sessionId: sessionRef.current,
        answers: convertedAnswers,
      });
      setResult(data);
      setPhase('done');
    } catch (err) {
      alert(err.response?.data?.message || 'Topshirishda xatolik');
      setPhase('taking');
    }
  }, [phase, answers, questions]);

  const formatTime = (secs) => `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

  if (phase === 'login') return (
    <AuthCard title="Test yechish" subtitle="Umumiy kirish — ro'yxatdan o'tish shart emas">
      <form onSubmit={handleLogin} className="flex flex-col gap-4 mt-6">
        <Field label="Ism-Familya">
          <Input placeholder="Alisher Nazarov" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        </Field>
        <Field label="Test kodi (login)">
          <Input className="font-mono" placeholder="math7" value={testLogin} onChange={(e) => setTestLogin(e.target.value)} required />
        </Field>
        <Field label="Test paroli">
          <Input type="password" placeholder="••••••" value={testPassword} onChange={(e) => setTestPassword(e.target.value)} required />
        </Field>

        {loginError && (
          <div className="bg-[var(--color-danger-bg)] border border-[var(--color-danger-border,var(--color-danger))] text-[var(--color-danger)] rounded-lg px-4 py-3 text-sm">
            {loginError}
          </div>
        )}

        <Button type="submit" size="lg" className="w-full mt-1" loading={loginLoading}>
          Testni boshlash →
        </Button>
      </form>
      <div className="text-center mt-5">
        <Link href="/login" className="text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] text-sm transition-colors">
          ← Orqaga
        </Link>
      </div>
    </AuthCard>
  );

  if (phase === 'submitting') return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg-subtle)]">
      <div className="text-[var(--color-fg-muted)] text-center flex flex-col items-center gap-3">
        <Loader2 size={36} className="animate-spin text-[var(--color-accent)]" />
        Topshirilmoqda...
      </div>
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
          <h2 className="text-2xl font-bold tracking-tight mb-1">Test yakunlandi!</h2>
          <div className="text-[var(--color-fg-muted)] mb-4">{result.studentName}</div>
          <div className={cn('text-5xl font-bold my-4', passed ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]')}>
            {pct}%
          </div>
          <div className="text-[var(--color-fg-muted)] mb-3">{result.score} / {result.maxScore} ball</div>
          <Badge variant={passed ? 'success' : 'danger'} size="md">
            {passed
              ? <><CheckCircle2 size={12} className="inline mr-1" />O'tdingiz!</>
              : <><XCircle size={12} className="inline mr-1" />O'ta olmadingiz</>}
          </Badge>

          {result.showAnswers && result.answers?.length > 0 && (
            <div className="mt-6 text-left flex flex-col gap-3">
              <h3 className="font-semibold text-sm">Javoblar</h3>
              {result.answers.map((a, i) => (
                <div
                  key={i}
                  className={cn(
                    'p-3 rounded-lg border-l-4 text-sm',
                    a.isCorrect
                      ? 'border-l-[var(--color-success)] bg-[var(--color-success-bg)]'
                      : 'border-l-[var(--color-danger)] bg-[var(--color-danger-bg)]'
                  )}
                >
                  <div className="font-medium mb-1">{i + 1}. {a.questionText}</div>
                  {a.chosenText && (
                    <div className="text-xs text-[var(--color-fg-muted)]">
                      Siz: <span className={a.isCorrect ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}>{a.chosenText}</span>
                    </div>
                  )}
                  {!a.isCorrect && (a.options || []).find((o) => o.isCorrect) && (
                    <div className="text-xs text-[var(--color-success)]">
                      To'g'ri: {(a.options || []).find((o) => o.isCorrect)?.text}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <Button
            variant="secondary"
            className="w-full mt-6"
            onClick={() => { setPhase('login'); setAnswers({}); setCurrent(0); }}
          >
            Yana bir marta
          </Button>
        </Card>
      </div>
    );
  }

  if (!questions.length) return null;
  const q = questions[current];
  const answered = Object.keys(answers).length;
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
        <div
          className="bg-[var(--color-accent)] h-full transition-all"
          style={{ width: `${Math.round((answered / questions.length) * 100)}%` }}
        />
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
                onClick={() => setAnswers((prev) => ({ ...prev, [current]: oi }))}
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
                submitTest(false);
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
