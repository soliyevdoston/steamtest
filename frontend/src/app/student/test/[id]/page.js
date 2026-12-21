'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import { startProctoring, stopProctoring } from '@/lib/proctoring';

export default function StudentTestPage() {
  const { id } = useParams();
  const router = useRouter();
  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(null);
  const [phase, setPhase] = useState('loading'); // loading | taking | submitting | done
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const timerRef = useRef(null);

  useEffect(() => {
    api.get(`/api/student/tests/${id}`)
      .then(({ data }) => {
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
      const { data } = await api.post(`/api/student/tests/${id}/submit`, { answers });
      setResult(data);
      setPhase('done');
    } catch (err) {
      setError(err.response?.data?.message || 'Xatolik yuz berdi');
      setPhase('taking');
    }
  }, [phase, id, answers]);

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
    <div className="min-h-screen flex items-center justify-center">
      {error ? <div className="text-red-500 text-center"><div className="text-5xl mb-4">❌</div>{error}</div> : <div className="text-slate-400">Yuklanmoqda...</div>}
    </div>
  );

  if (phase === 'done' && result) return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
      <div className="card p-8 w-full max-w-sm text-center">
        <div className="text-6xl mb-4">{(result.percentage || 0) >= 60 ? '🎉' : '😞'}</div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Test yakunlandi!</h2>
        <div className={`text-5xl font-bold my-4 ${(result.percentage || 0) >= 60 ? 'text-emerald-600' : 'text-red-600'}`}>{result.percentage}%</div>
        <div className="text-slate-600 dark:text-slate-400 mb-6">{result.score} / {result.maxScore} ball</div>
        <button onClick={() => router.push('/student/results')} className="btn-primary w-full">Natijalarni ko'rish</button>
      </div>
    </div>
  );

  if (phase === 'submitting') return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-slate-400 text-center"><div className="text-4xl mb-3">⏳</div>Topshirilmoqda...</div>
    </div>
  );

  if (!questions.length) return null;
  const q = questions[current];
  const answered = Object.keys(answers).length;
  const pct = Math.round((answered / questions.length) * 100);
  const isLow = timeLeft !== null && timeLeft < 60;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col">
      {/* Header */}
      <div className="bg-indigo-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="text-sm font-medium truncate max-w-xs">{test?.title}</div>
        <div className={`font-mono font-bold text-lg ${isLow ? 'text-red-400 animate-pulse' : 'text-white'}`}>
          ⏱ {timeLeft !== null ? formatTime(timeLeft) : '--:--'}
        </div>
      </div>

      {/* Progress */}
      <div className="bg-indigo-800 h-1.5">
        <div className="bg-indigo-400 h-full transition-all" style={{ width: `${pct}%` }} />
      </div>

      {/* Question */}
      <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-slate-500">{current + 1} / {questions.length}</span>
          <span className="text-sm text-slate-500">{answered} ta javob berildi</span>
        </div>

        <div className="card p-5 mb-4">
          <p className="text-slate-900 dark:text-white font-medium text-base">{q.text}</p>
          {q.imageUrl && <img src={q.imageUrl} alt="" className="mt-3 rounded-lg max-h-48 object-contain" />}
        </div>

        <div className="space-y-2.5 mb-6">
          {(q.options || []).map((opt, oi) => {
            const selected = answers[current] === oi;
            return (
              <button
                key={oi}
                onClick={() => selectAnswer(current, oi)}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 text-left transition-all ${selected ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30' : 'border-slate-200 dark:border-slate-600 hover:border-indigo-300 bg-white dark:bg-slate-800'}`}
              >
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${selected ? 'bg-indigo-500 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'}`}>
                  {String.fromCharCode(65 + oi)}
                </span>
                <span className={`text-sm ${selected ? 'text-indigo-900 dark:text-indigo-100 font-medium' : 'text-slate-700 dark:text-slate-300'}`}>{opt.text}</span>
              </button>
            );
          })}
        </div>

        {/* Navigation */}
        <div className="flex gap-3">
          <button
            onClick={() => setCurrent((c) => Math.max(0, c - 1))}
            disabled={current === 0}
            className="btn-secondary flex-1 disabled:opacity-40"
          >← Oldingi</button>
          {current < questions.length - 1 ? (
            <button onClick={() => setCurrent((c) => c + 1)} className="btn-primary flex-1">Keyingi →</button>
          ) : (
            <button
              onClick={() => {
                const unanswered = questions.length - answered;
                if (unanswered > 0 && !confirm(`${unanswered} ta savol javobsiz qoldi. Baribir topshirish?`)) return;
                handleSubmit(false);
              }}
              className="btn-primary flex-1 bg-emerald-600 hover:bg-emerald-700"
            >
              ✅ Topshirish
            </button>
          )}
        </div>

        {/* Question grid */}
        <div className="mt-6">
          <div className="text-xs text-slate-400 mb-2">Savollar</div>
          <div className="flex flex-wrap gap-1.5">
            {questions.map((_, qi) => (
              <button key={qi} onClick={() => setCurrent(qi)}
                className={`w-8 h-8 rounded text-xs font-medium transition-colors ${qi === current ? 'bg-indigo-600 text-white' : answers[qi] !== undefined ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'}`}>
                {qi + 1}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
