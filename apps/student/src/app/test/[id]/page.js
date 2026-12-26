'use client';
import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { startProctoring, stopProctoring } from '@/lib/proctoring';
import { getSocket } from '@/lib/socket';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import {
  AlertTriangle, Clock, Send, Loader2, Trophy, Frown,
  CheckCircle2, XCircle, Check, X,
} from 'lucide-react';

const imgSrc = (url) => url?.replace(/^http:\/\//i, 'https://') || '';

export default function StudentTestPage() {
  const { id } = useParams();
  const router = useRouter();

  const [phase, setPhase] = useState('loading'); // loading | ready | running | submitting | done | error
  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [warnings, setWarnings] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [submitFailed, setSubmitFailed] = useState(false);
  const [exitPrompt, setExitPrompt] = useState(null);

  const timerRef = useRef(null);
  const submittingRef = useRef(false);
  const answersRef = useRef({});
  const questionsRef = useRef([]);
  const sessionIdRef = useRef(null);

  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { questionsRef.current = questions; }, [questions]);

  useEffect(() => {
    api.get(`/api/student/tests/${id}`)
      .then(({ data }) => {
        const sid = data.sessionId;
        sessionIdRef.current = sid;
        setTest({ title: data.title, duration: data.duration });
        setQuestions(data.questions || []);
        setTimeLeft((data.duration || 30) * 60);
        try {
          const saved = localStorage.getItem(`answers_${sid}`);
          if (saved) {
            const parsed = JSON.parse(saved);
            setAnswers(parsed);
            answersRef.current = parsed;
          }
        } catch {}
        setPhase('ready');
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Test yuklanmadi');
        setPhase('error');
      });

    return () => {
      stopProctoring();
      clearInterval(timerRef.current);
      getSocket()?.off('force-stop-test');
    };
  }, [id]);

  // Auto-save answers to localStorage during test
  useEffect(() => {
    if (phase !== 'running' || !sessionIdRef.current) return;
    try { localStorage.setItem(`answers_${sessionIdRef.current}`, JSON.stringify(answers)); } catch {}
  }, [answers, phase]);

  // Navigation lock while running
  useEffect(() => {
    if (phase !== 'running') return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = 'Test davom etmoqda. Sahifani yopsangiz test yakunlanadi.';
      return e.returnValue;
    };
    const onClick = (e) => {
      const anchor = e.target.closest('a[href]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#')) return;
      if (anchor.target === '_blank') return;
      try {
        const url = new URL(href, window.location.origin);
        if (url.pathname === window.location.pathname) return;
      } catch {}
      e.preventDefault();
      e.stopPropagation();
      setExitPrompt({ type: 'link', url: href });
    };
    const onPopState = () => {
      window.history.pushState(null, '', window.location.href);
      setExitPrompt({ type: 'back' });
    };
    window.history.pushState(null, '', window.location.href);
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onPopState);
    };
  }, [phase]);

  const beginTest = () => {
    setPhase('running');
    startProctoring({
      onWarn: ({ count, exceeded }) => {
        setWarnings(count);
        if (exceeded) handleSubmit(true);
      },
    });
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) { clearInterval(timerRef.current); handleSubmit(true); return 0; }
        return t - 1;
      });
    }, 1000);
    const socket = getSocket();
    if (socket) {
      socket.off('force-stop-test');
      socket.on('force-stop-test', () => handleSubmit(true));
    }
  };

  const handleSubmit = async (forced = false) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitFailed(false);
    setPhase('submitting');
    clearInterval(timerRef.current);
    stopProctoring();
    getSocket()?.off('force-stop-test');
    try {
      const curQuestions = questionsRef.current;
      const curAnswers = answersRef.current;
      const convertedAnswers = curQuestions
        .filter((q) => curAnswers[q.id] !== undefined)
        .map((q) => ({ questionId: Number(q.id), optionIndex: Number(curAnswers[q.id]) }));
      const { data } = await api.post(`/api/student/tests/${id}/submit`, {
        sessionId: sessionIdRef.current,
        answers: convertedAnswers,
      });
      try { localStorage.removeItem(`answers_${sessionIdRef.current}`); } catch {}
      setResult(data);
      setPhase('done');
    } catch (err) {
      submittingRef.current = false;
      setSubmitFailed(true);
      setError(err.response?.data?.message || "Topshirishda xatolik. Internetni tekshirib, qayta urining.");
      setPhase('error');
    }
  };

  const confirmAndFinish = () => {
    const unanswered = questionsRef.current.length - Object.keys(answersRef.current).length;
    if (unanswered > 0) {
      setExitPrompt({ type: 'submit', unanswered });
    } else {
      handleSubmit(false);
    }
  };

  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const scrollToQuestion = (i) => {
    document.getElementById(`savol-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (phase === 'loading') return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg-subtle)]">
      <div className="text-[var(--color-fg-muted)] flex items-center gap-2">
        <Loader2 size={20} className="animate-spin" /> Yuklanmoqda...
      </div>
    </div>
  );

  if (phase === 'error') return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[var(--color-bg-subtle)]">
      <Card className="w-full max-w-sm">
        <h2 className="font-semibold mb-2">Xatolik</h2>
        <p className="text-sm text-[var(--color-fg-muted)] mb-4">{error}</p>
        <div className="flex flex-wrap gap-2">
          {submitFailed && (
            <Button onClick={() => { submittingRef.current = false; handleSubmit(true); }}>
              <Send size={14} className="mr-1" /> Qayta yuborish
            </Button>
          )}
          <Button variant={submitFailed ? 'secondary' : 'primary'} onClick={() => router.push('/tests')}>
            Testlarga qaytish
          </Button>
        </div>
      </Card>
    </div>
  );

  if (phase === 'ready') return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--color-bg-subtle)]">
      <Card className="w-full max-w-xl">
        <h2 className="text-2xl font-bold mb-2">{test?.title}</h2>
        <p className="text-sm text-[var(--color-fg-muted)] mb-6">
          {questions.length} ta savol · {test?.duration} daqiqa
        </p>
        <div className="rounded-lg border border-amber-300/50 dark:border-amber-700/40 bg-amber-50/50 dark:bg-amber-950/20 p-3 mb-6 text-sm">
          <div className="flex items-start gap-2">
            <AlertTriangle size={16} className="text-amber-500 mt-0.5 shrink-0" />
            <div>
              <strong>Diqqat:</strong> Test paytida boshqa oynaga o'tish, nusxa ko'chirish, F12 va o'ng tugma taqiqlanadi.
              3 ta ogohlantirishdan keyin test avtomatik yuboriladi.
            </div>
          </div>
        </div>
        <Button onClick={beginTest} className="w-full" size="lg">
          Boshlash
        </Button>
      </Card>
    </div>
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
    const showAnswers = result.test?.showAnswersToStudent;
    const detailedAnswers = result.answers || [];
    return (
      <div className="min-h-screen bg-[var(--color-bg-subtle)] px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Card className="text-center mb-4">
            <div className="flex justify-center mb-3">
              {passed
                ? <Trophy size={48} className="text-amber-500" />
                : <Frown size={48} className="text-[var(--color-danger)]" />}
            </div>
            <div className={cn('text-5xl font-bold mb-2', passed ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]')}>
              {pct}%
            </div>
            <p className="text-[var(--color-fg-muted)] mb-1">{result.score} / {result.maxScore} ball</p>
            <div className="mt-3 mb-5">
              <Badge variant={passed ? 'success' : 'danger'} size="md">
                {passed
                  ? <><CheckCircle2 size={12} className="inline mr-1" />O'tdingiz!</>
                  : <><XCircle size={12} className="inline mr-1" />O'ta olmadingiz</>}
              </Badge>
            </div>
            <div className="flex gap-2 justify-center">
              <Button variant="secondary" onClick={() => router.push('/results')}>Natijalarim</Button>
              <Button onClick={() => router.push('/dashboard')}>Bosh sahifa</Button>
            </div>
          </Card>

          {showAnswers && detailedAnswers.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="font-semibold text-sm px-1">Savol tahlili</h3>
              {detailedAnswers.map((a, i) => (
                <Card
                  key={i}
                  padding="sm"
                  className={cn('border-l-4', a.isCorrect ? 'border-l-[var(--color-success)]' : 'border-l-[var(--color-danger)]')}
                >
                  <div className="flex items-start gap-2 mb-2 px-1">
                    <Badge variant={a.isCorrect ? 'success' : 'danger'} size="xs" className="shrink-0 mt-0.5">
                      {a.isCorrect ? <Check size={10} /> : <X size={10} />}
                    </Badge>
                    <span className="text-[13px] font-medium">{i + 1}. {a.questionText}</span>
                  </div>
                  {!a.isCorrect && (
                    <div className="ml-7 flex flex-col gap-1 text-xs mt-1">
                      {a.chosenText && (
                        <div className="px-2 py-1 rounded bg-[var(--color-danger-bg)] text-[var(--color-danger)]">
                          Siz: {a.chosenText}
                        </div>
                      )}
                      {(a.options || []).find((o) => o.isCorrect) && (
                        <div className="px-2 py-1 rounded bg-[var(--color-success-bg)] text-[var(--color-success)]">
                          To'g'ri: {(a.options || []).find((o) => o.isCorrect)?.text}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // running phase — all questions vertical
  const total = questions.length;
  const answered = Object.keys(answers).length;

  return (
    <div className="min-h-screen" style={{
      backgroundColor: '#f8f9fb',
      backgroundImage: [
        'linear-gradient(rgba(0,0,0,0.07) 1px, transparent 1px)',
        'linear-gradient(90deg, rgba(0,0,0,0.07) 1px, transparent 1px)',
        'linear-gradient(rgba(0,0,0,0.035) 1px, transparent 1px)',
        'linear-gradient(90deg, rgba(0,0,0,0.035) 1px, transparent 1px)',
      ].join(', '),
      backgroundSize: '50px 50px, 50px 50px, 150px 150px, 150px 150px',
    }}>
      {/* Sticky top bar */}
      <div className="sticky top-0 z-30 bg-[var(--color-bg)]/95 backdrop-blur border-b border-[var(--color-border)] px-4 py-2">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-4 text-sm">
              <span className={cn(
                'flex items-center gap-1.5 font-mono font-semibold',
                timeLeft > 0 && timeLeft <= 60 ? 'text-[var(--color-danger)] animate-pulse' : ''
              )}>
                <Clock size={14} /> {fmtTime(timeLeft)}
              </span>
              <span className="text-[var(--color-fg-muted)]">{answered} / {total}</span>
              {warnings > 0 && (
                <span className="text-xs text-amber-500 font-medium">⚠ {warnings}/3</span>
              )}
            </div>
            <Button size="sm" onClick={confirmAndFinish}>
              <Send size={14} className="mr-1" /> Yakunlash
            </Button>
          </div>
          {/* Question grid navigation */}
          <div className="flex gap-1 overflow-x-auto pb-1">
            {questions.map((q, i) => {
              const qid = q.id ?? i + 1;
              const ans = answers[qid] != null;
              return (
                <button
                  key={i}
                  onClick={() => scrollToQuestion(i)}
                  className={cn(
                    'h-6 min-w-6 px-1 text-[11px] rounded font-medium shrink-0 transition-colors',
                    ans
                      ? 'bg-emerald-500 text-white'
                      : 'bg-white/80 text-[var(--color-fg-muted)] border border-[var(--color-border)]'
                  )}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* All questions */}
      <div className="max-w-3xl mx-auto px-4 py-4 flex flex-col gap-4">
        {questions.map((q, qi) => {
          const qid = q.id ?? qi + 1;
          return (
            <Card key={qid} id={`savol-${qi}`} className="scroll-mt-24">
              <div className="text-xs text-[var(--color-fg-muted)] mb-2">Savol {qi + 1} / {total}</div>
              <p className="text-[var(--color-fg)] font-medium text-base mb-3 whitespace-pre-wrap">{q.text}</p>
              {q.imageUrl && (
                <img src={imgSrc(q.imageUrl)} alt="" className="mb-3 rounded-lg max-h-48 object-contain" />
              )}
              <div className="flex flex-col gap-2">
                {(q.options || []).map((opt, oi) => {
                  const selected = answers[qid] === oi;
                  return (
                    <button
                      key={oi}
                      onClick={() => setAnswers((a) => ({ ...a, [qid]: oi }))}
                      className={cn(
                        'w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition-all',
                        selected
                          ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/5'
                          : 'border-[var(--color-border)] hover:border-[var(--color-accent)]/50 bg-[var(--color-bg)]'
                      )}
                    >
                      <span className={cn(
                        'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0',
                        selected ? 'bg-[var(--color-accent)] text-white' : 'bg-[var(--color-bg-muted)] text-[var(--color-fg-muted)]'
                      )}>
                        {String.fromCharCode(65 + oi)}
                      </span>
                      <span className={cn(
                        'text-sm flex-1',
                        selected ? 'text-[var(--color-accent)] font-medium' : 'text-[var(--color-fg)]'
                      )}>
                        {opt.text}
                      </span>
                      {opt.imageUrl && (
                        <img src={imgSrc(opt.imageUrl)} alt="" className="rounded max-h-24 object-contain ml-2 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </Card>
          );
        })}

        {/* Bottom status grid */}
        <Card className="mt-2">
          <div className="text-xs text-[var(--color-fg-muted)] mb-2">
            Javoblar holati — {answered} / {total} belgilandi
            {answered < total && (
              <span className="text-amber-500"> · {total - answered} ta javobsiz</span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {questions.map((q, i) => {
              const qid = q.id ?? i + 1;
              const ans = answers[qid] != null;
              return (
                <button
                  key={i}
                  onClick={() => scrollToQuestion(i)}
                  title={ans ? `${i + 1}-savol: belgilangan` : `${i + 1}-savol: javobsiz`}
                  className={cn(
                    'h-9 w-9 text-xs rounded-md font-semibold transition-colors',
                    ans
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'bg-white text-[var(--color-fg-muted)] border border-[var(--color-border)]'
                  )}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </Card>

        <div className="mb-10 flex justify-center">
          <Button size="lg" onClick={confirmAndFinish}>
            <Send size={16} className="mr-1" /> Testni yakunlash ({answered}/{total} javob berildi)
          </Button>
        </div>
      </div>

      {exitPrompt && (
        <ExitPromptModal
          exitPrompt={exitPrompt}
          onCancel={() => setExitPrompt(null)}
          onConfirm={async () => {
            const target = exitPrompt;
            setExitPrompt(null);
            await handleSubmit(false);
            if (target.type === 'link' && target.url) router.push(target.url);
            else if (target.type === 'back') router.back();
          }}
        />
      )}
    </div>
  );
}

function ExitPromptModal({ exitPrompt, onCancel, onConfirm }) {
  const isSubmit = exitPrompt?.type === 'submit';
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-sm rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] shadow-xl p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg shrink-0 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
            <AlertTriangle size={20} />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold leading-tight">
              {isSubmit ? 'Testni yakunlash' : "Boshqa sahifaga o'tmoqchimisiz?"}
            </h3>
            <p className="text-sm text-[var(--color-fg-muted)] mt-1 leading-relaxed">
              {isSubmit
                ? `${exitPrompt.unanswered} ta savol javobsiz qoldi. Baribir yakunlaysizmi?`
                : "Test hozir davom etmoqda. Boshqa sahifaga o'tsangiz, test yakunlanadi va javoblaringiz yuboriladi."}
            </p>
          </div>
        </div>
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <Button variant="secondary" onClick={onCancel}>
            {isSubmit ? 'Bekor qilish' : "Davom etish"}
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {isSubmit ? 'Ha, yakunlash' : 'Yakunlash va chiqish'}
          </Button>
        </div>
      </div>
    </div>
  );
}
