'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';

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

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Yuklanmoqda...</div>;
  if (!result) return <div className="text-center py-16 text-red-500">Natija topilmadi</div>;

  const pct = result.percentage || 0;
  const name = result.studentName || result.student?.fullName || "Noma'lum";
  const answers = result.answers || [];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href={`/admin/results?testId=${result.testId}`} className="text-slate-400 hover:text-slate-600">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Natija tahlili</h1>
      </div>

      {/* Overview */}
      <div className="card p-5 mb-5">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="text-xl font-bold text-slate-900 dark:text-white">{name}</div>
            {result.student?.username && <div className="text-sm text-slate-400 font-mono mt-0.5">@{result.student.username}</div>}
            <div className="text-sm text-slate-500 mt-1">Test: <span className="font-medium text-slate-700 dark:text-slate-300">{result.test?.title || '—'}</span></div>
            <div className="text-xs text-slate-400 mt-0.5">{result.createdAt ? new Date(result.createdAt).toLocaleString('uz-UZ') : ''}</div>
          </div>
          <div className="text-right">
            <div className={`text-5xl font-bold ${pct >= 60 ? 'text-emerald-600' : pct >= 40 ? 'text-yellow-600' : 'text-red-600'}`}>{pct}%</div>
            <div className="text-slate-500 text-sm mt-1">{result.score} / {result.maxScore} ball</div>
            {result.timeTaken && <div className="text-xs text-slate-400 mt-0.5">⏱ {Math.floor(result.timeTaken / 60)}:{String(result.timeTaken % 60).padStart(2, '0')}</div>}
          </div>
        </div>
      </div>

      {/* Note */}
      <div className="card p-5 mb-5">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Izoh (admin)</label>
        <div className="flex gap-3">
          <input className="input flex-1" placeholder="O'quvchi haqida izoh..." value={note} onChange={(e) => setNote(e.target.value)} />
          <button onClick={saveNote} className="btn-secondary text-sm" disabled={savingNote}>{savingNote ? '...' : 'Saqlash'}</button>
        </div>
      </div>

      {/* Answers */}
      {answers.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-semibold text-slate-900 dark:text-white">Javoblar ({answers.length} ta savol)</h2>
          {answers.map((a, i) => {
            const isCorrect = a.isCorrect;
            return (
              <div key={i} className={`card p-5 border-l-4 ${isCorrect ? 'border-l-emerald-500' : 'border-l-red-500'}`}>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="font-medium text-slate-900 dark:text-white text-sm">{i + 1}. {a.questionText}</div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isCorrect ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30' : 'bg-red-100 text-red-700 dark:bg-red-900/30'}`}>
                      {isCorrect ? '✓ To\'g\'ri' : '✗ Noto\'g\'ri'}
                    </span>
                    <span className="text-xs text-slate-400">{a.points || 0} ball</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {(a.options || []).map((opt, oi) => {
                    const wasChosen = a.chosenOption === oi || a.chosenIndex === oi;
                    const isRight = opt.isCorrect;
                    return (
                      <div key={oi} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm ${isRight ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300' : wasChosen ? 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300' : 'text-slate-600 dark:text-slate-400'}`}>
                        <span className="w-5 text-xs text-slate-400">{String.fromCharCode(65 + oi)})</span>
                        <span className="flex-1">{opt.text}</span>
                        {wasChosen && !isRight && <span className="text-xs">← tanlandi</span>}
                        {isRight && <span className="text-xs">✓</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
