'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';

export default function StudentResultDetailPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/api/student/results/${id}`).then(({ data }) => setResult(data)).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Yuklanmoqda...</div>;
  if (!result) return <div className="text-center py-16 text-red-500">Natija topilmadi</div>;

  const pct = result.percentage || 0;
  const answers = result.answers || [];
  const showAnswers = result.test?.showAnswersToStudent;

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/student/results" className="text-slate-400 hover:text-slate-600">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Natija</h1>
      </div>

      {/* Overview */}
      <div className="card p-6 mb-5 text-center">
        <div className={`text-6xl font-bold mb-2 ${pct >= 60 ? 'text-emerald-600' : pct >= 40 ? 'text-yellow-600' : 'text-red-600'}`}>{pct}%</div>
        <div className="text-slate-600 dark:text-slate-400 text-lg mb-1">{result.score} / {result.maxScore} ball</div>
        <div className="text-slate-900 dark:text-white font-medium">{result.test?.title}</div>
        {result.timeTaken && <div className="text-slate-400 text-sm mt-1">⏱ {Math.floor(result.timeTaken / 60)}:{String(result.timeTaken % 60).padStart(2, '0')}</div>}
        {result.note && <div className="mt-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg px-4 py-2 text-sm text-indigo-700 dark:text-indigo-300">📝 {result.note}</div>}
        <div className={`mt-4 inline-block px-5 py-2 rounded-full font-semibold text-sm ${pct >= 60 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
          {pct >= 60 ? '✅ O\'tdingiz!' : '❌ O\'ta olmadingiz'}
        </div>
      </div>

      {/* Answers — only if showAnswersToStudent */}
      {showAnswers && answers.length > 0 ? (
        <div className="space-y-4">
          <h2 className="font-semibold text-slate-900 dark:text-white">Javoblar tahlili</h2>
          {answers.map((a, i) => (
            <div key={i} className={`card p-4 border-l-4 ${a.isCorrect ? 'border-l-emerald-500' : 'border-l-red-500'}`}>
              <div className="flex items-start gap-2 mb-2">
                <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full mt-0.5 ${a.isCorrect ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                  {a.isCorrect ? '✓' : '✗'}
                </span>
                <span className="text-sm font-medium text-slate-900 dark:text-white">{i + 1}. {a.questionText}</span>
              </div>
              <div className="space-y-1 ml-6">
                {(a.options || []).map((opt, oi) => {
                  const wasChosen = a.chosenOption === oi || a.chosenIndex === oi;
                  const isRight = opt.isCorrect;
                  return (
                    <div key={oi} className={`text-sm px-2 py-1 rounded flex items-center gap-2 ${isRight ? 'text-emerald-700 dark:text-emerald-400 font-medium' : wasChosen ? 'text-red-600 dark:text-red-400' : 'text-slate-500'}`}>
                      <span className="text-xs text-slate-400 w-4">{String.fromCharCode(65 + oi)})</span>
                      {opt.text}
                      {wasChosen && !isRight && <span className="text-xs ml-auto">← siz</span>}
                      {isRight && <span className="text-xs ml-auto">✓ to'g'ri</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : !showAnswers && answers.length > 0 ? (
        <div className="card p-6 text-center text-slate-400 text-sm">Javoblar ko'rsatilmaydi</div>
      ) : null}
    </div>
  );
}
