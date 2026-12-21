'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { startProctoring, stopProctoring } from '@/lib/proctoring';
import Link from 'next/link';

export default function TakeTestPage() {
  const router = useRouter();

  // Login form state
  const [testLogin, setTestLogin] = useState('');
  const [testPassword, setTestPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Test state
  const [phase, setPhase] = useState('login'); // login | taking | submitting | done
  const [test, setTest] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(null);
  const [result, setResult] = useState(null);
  const timerRef = useRef(null);
  const sessionRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => () => { stopProctoring(); if (timerRef.current) clearInterval(timerRef.current); }, []);

  // Timer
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
      sessionRef.current = data.sessionToken;
      setTest(data.test);
      setQuestions(data.questions || []);
      setTimeLeft((data.test.duration || 30) * 60);
      setPhase('taking');
      startProctoring(() => submitTest(true));
    } catch (err) {
      setLoginError(err.response?.data?.message || err.message || 'Login yoki parol noto\'g\'ri');
    }
    setLoginLoading(false);
  };

  const submitTest = useCallback(async (forced = false) => {
    if (phase === 'submitting' || phase === 'done') return;
    setPhase('submitting');
    stopProctoring();
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      const { data } = await api.post('/api/student/public-test-submit', {
        sessionToken: sessionRef.current,
        answers,
      });
      setResult(data);
      setPhase('done');
    } catch (err) {
      alert(err.response?.data?.message || 'Topshirishda xatolik');
      setPhase('taking');
    }
  }, [phase, answers]);

  const formatTime = (secs) => `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

  // ===== LOGIN =====
  if (phase === 'login') return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <img src="/logo.svg" alt="SteamTest" className="h-12 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Test yechish</h1>
          <p className="text-slate-500 text-sm mt-1">Umumiy kirish (Ro'yxatdan o'tish shart emas)</p>
        </div>

        <div className="card p-6">
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Ism-Familya *</label>
              <input className="input" placeholder="Alisher Nazarov" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Test kodi (login) *</label>
              <input className="input font-mono" placeholder="math7" value={testLogin} onChange={(e) => setTestLogin(e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Test paroli *</label>
              <input className="input" type="password" placeholder="••••••" value={testPassword} onChange={(e) => setTestPassword(e.target.value)} required />
            </div>

            {loginError && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-lg px-4 py-3 text-sm">
                {loginError}
              </div>
            )}

            <button type="submit" className="btn-primary w-full" disabled={loginLoading}>
              {loginLoading ? 'Tekshirilmoqda...' : 'Testni boshlash →'}
            </button>
          </form>
        </div>

        <div className="text-center mt-5">
          <Link href="/login" className="text-slate-400 hover:text-slate-600 text-sm">← Orqaga</Link>
        </div>
      </div>
    </div>
  );

  // ===== SUBMITTING =====
  if (phase === 'submitting') return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-slate-400 text-center"><div className="text-4xl mb-3">⏳</div>Topshirilmoqda...</div>
    </div>
  );

  // ===== DONE =====
  if (phase === 'done' && result) return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
      <div className="card p-8 w-full max-w-sm text-center">
        <div className="text-6xl mb-4">{(result.percentage || 0) >= 60 ? '🎉' : '😞'}</div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Test yakunlandi!</h2>
        <div className="text-slate-500 mb-4">{result.studentName}</div>
        <div className={`text-5xl font-bold my-4 ${(result.percentage || 0) >= 60 ? 'text-emerald-600' : 'text-red-600'}`}>{result.percentage}%</div>
        <div className="text-slate-600 dark:text-slate-400 mb-2">{result.score} / {result.maxScore} ball</div>
        <div className={`inline-block mt-2 px-5 py-2 rounded-full font-semibold text-sm ${(result.percentage || 0) >= 60 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
          {(result.percentage || 0) >= 60 ? '✅ O\'tdingiz!' : '❌ O\'ta olmadingiz'}
        </div>

        {/* Answers breakdown if allowed */}
        {result.showAnswers && result.answers?.length > 0 && (
          <div className="mt-6 text-left space-y-3">
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm">Javoblar</h3>
            {result.answers.map((a, i) => (
              <div key={i} className={`p-3 rounded-lg border-l-4 text-sm ${a.isCorrect ? 'border-l-emerald-500 bg-emerald-50 dark:bg-emerald-900/10' : 'border-l-red-500 bg-red-50 dark:bg-red-900/10'}`}>
                <div className="font-medium text-slate-800 dark:text-slate-200 mb-1">{i + 1}. {a.questionText}</div>
                {a.chosenText && <div className="text-slate-500 text-xs">Siz: <span className={a.isCorrect ? 'text-emerald-700' : 'text-red-600'}>{a.chosenText}</span></div>}
                {!a.isCorrect && a.correctText && <div className="text-xs text-emerald-700 dark:text-emerald-400">To'g'ri: {a.correctText}</div>}
              </div>
            ))}
          </div>
        )}

        <button onClick={() => { setPhase('login'); setAnswers({}); setCurrent(0); }} className="btn-secondary w-full mt-6 text-sm">
          Yana bir marta
        </button>
      </div>
    </div>
  );

  // ===== TAKING TEST =====
  if (!questions.length) return null;
  const q = questions[current];
  const answered = Object.keys(answers).length;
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
      <div className="bg-indigo-800 h-1.5">
        <div className="bg-indigo-400 h-full transition-all" style={{ width: `${Math.round((answered / questions.length) * 100)}%` }} />
      </div>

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
                onClick={() => setAnswers((prev) => ({ ...prev, [current]: oi }))}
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

        <div className="flex gap-3">
          <button onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0} className="btn-secondary flex-1 disabled:opacity-40">← Oldingi</button>
          {current < questions.length - 1 ? (
            <button onClick={() => setCurrent((c) => c + 1)} className="btn-primary flex-1">Keyingi →</button>
          ) : (
            <button
              onClick={() => {
                const unanswered = questions.length - answered;
                if (unanswered > 0 && !confirm(`${unanswered} ta savol javobsiz qoldi. Baribir topshirish?`)) return;
                submitTest(false);
              }}
              className="btn-primary flex-1 bg-emerald-600 hover:bg-emerald-700"
            >✅ Topshirish</button>
          )}
        </div>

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
