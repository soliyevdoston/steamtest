'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';

const newOption = () => ({ text: '', isCorrect: false, imageUrl: '' });

export default function EditTestPage() {
  const { id } = useParams();
  const router = useRouter();
  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [groups, setGroups] = useState([]);

  // Form state
  const [title, setTitle] = useState('');
  const [testLogin, setTestLogin] = useState('');
  const [testPassword, setTestPassword] = useState('');
  const [duration, setDuration] = useState(30);
  const [isPublic, setIsPublic] = useState(true);
  const [groupIds, setGroupIds] = useState([]);
  const [showAnswersToStudent, setShowAnswersToStudent] = useState(false);
  const [randomizeQ, setRandomizeQ] = useState(true);
  const [randomizeO, setRandomizeO] = useState(false);
  const [questionsPerAttempt, setQuestionsPerAttempt] = useState('');
  const [questions, setQuestions] = useState([]);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [testRes, groupsRes] = await Promise.all([api.get(`/api/tests/${id}`), api.get('/api/groups')]);
        const t = testRes.data;
        setTest(t);
        setTitle(t.title || '');
        setTestLogin(t.testLogin || '');
        setTestPassword(t.testPassword || '');
        setDuration(t.duration || 30);
        setIsPublic(t.isPublic ?? true);
        setGroupIds((t.groups || []).map((g) => g.id));
        setShowAnswersToStudent(t.showAnswersToStudent || false);
        setRandomizeQ(t.randomizeQuestions ?? true);
        setRandomizeO(t.randomizeOptions || false);
        setQuestionsPerAttempt(t.questionsPerAttempt || '');
        setQuestions((t.questions || []).map((q) => ({ ...q, _key: q.id || Math.random(), options: (q.options || []).map((o) => ({ ...o })) })));
        setGroups(groupsRes.data);
      } catch { setError('Test yuklanmadi'); }
      setLoading(false);
    };
    fetchAll();
  }, [id]);

  // Question helpers
  const updateQ = (key, field, val) => setQuestions((prev) => prev.map((q) => q._key === key ? { ...q, [field]: val } : q));
  const updateOpt = (qKey, idx, field, val) =>
    setQuestions((prev) => prev.map((q) => {
      if (q._key !== qKey) return q;
      const opts = q.options.map((o, i) => {
        if (field === 'isCorrect') return { ...o, isCorrect: i === idx };
        return i === idx ? { ...o, [field]: val } : o;
      });
      return { ...q, options: opts };
    }));
  const addOpt = (qKey) => setQuestions((prev) => prev.map((q) => q._key === qKey ? { ...q, options: [...q.options, newOption()] } : q));
  const removeOpt = (qKey, idx) =>
    setQuestions((prev) => prev.map((q) => {
      if (q._key !== qKey) return q;
      const opts = q.options.filter((_, i) => i !== idx);
      if (!opts.some((o) => o.isCorrect) && opts.length) opts[0].isCorrect = true;
      return { ...q, options: opts };
    }));
  const removeQ = (key) => setQuestions((prev) => prev.filter((q) => q._key !== key));
  const addQ = () => setQuestions((prev) => [...prev, { _key: Date.now() + Math.random(), text: '', points: 1, imageUrl: '', options: [{ text: '', isCorrect: true, imageUrl: '' }, { text: '', isCorrect: false, imageUrl: '' }, { text: '', isCorrect: false, imageUrl: '' }, { text: '', isCorrect: false, imageUrl: '' }] }]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim()) { setError('Sarlavha kiritilmagan'); return; }
    setSaving(true); setError('');
    try {
      const qs = questions.map((q, i) => ({ id: i + 1, text: q.text, imageUrl: q.imageUrl || '', points: Number(q.points) || 1, options: q.options.map((o) => ({ text: o.text, isCorrect: o.isCorrect, imageUrl: o.imageUrl || '' })) }));
      await api.put(`/api/tests/${id}`, {
        title, testLogin, testPassword, duration: Number(duration), isPublic, groupIds,
        showAnswersToStudent, randomizeQuestions: randomizeQ, randomizeOptions: randomizeO,
        questionsPerAttempt: questionsPerAttempt ? Number(questionsPerAttempt) : null,
        questions: qs,
      });
      router.push('/admin/tests');
    } catch (err) { setError(err.message); }
    setSaving(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Yuklanmoqda...</div>;
  if (!test) return <div className="text-center py-16 text-red-500">{error || 'Test topilmadi'}</div>;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/tests" className="text-slate-400 hover:text-slate-600">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Testni tahrirlash</h1>
      </div>

      {error && <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-lg px-4 py-3 text-sm mb-5">{error}</div>}

      <form onSubmit={handleSave}>
        {/* Meta */}
        <div className="card p-5 mb-5">
          <h2 className="font-semibold text-slate-900 dark:text-white mb-4">Test ma'lumotlari</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Sarlavha</label>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Test login</label>
              <input className="input font-mono" value={testLogin} onChange={(e) => setTestLogin(e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Test paroli</label>
              <input className="input" value={testPassword} onChange={(e) => setTestPassword(e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Davomiylik (daqiqa)</label>
              <input className="input" type="number" min={5} max={300} value={duration} onChange={(e) => setDuration(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Har urinishda savollar soni</label>
              <input className="input" type="number" min={1} placeholder="Hammasi" value={questionsPerAttempt} onChange={(e) => setQuestionsPerAttempt(e.target.value)} />
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Kirish turi</label>
            <div className="flex gap-3 flex-wrap">
              <label className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 cursor-pointer ${isPublic ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30' : 'border-slate-200 dark:border-slate-600'}`}>
                <input type="radio" checked={isPublic} onChange={() => setIsPublic(true)} className="accent-indigo-600" />
                <span className="text-sm font-medium text-slate-900 dark:text-white">🌐 Umumiy</span>
              </label>
              <label className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 cursor-pointer ${!isPublic ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30' : 'border-slate-200 dark:border-slate-600'}`}>
                <input type="radio" checked={!isPublic} onChange={() => setIsPublic(false)} className="accent-indigo-600" />
                <span className="text-sm font-medium text-slate-900 dark:text-white">🔒 Faqat guruh</span>
              </label>
            </div>
            {groups.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {groups.map((g) => {
                  const sel = groupIds.includes(g.id);
                  return (
                    <button key={g.id} type="button"
                      onClick={() => setGroupIds((prev) => sel ? prev.filter((x) => x !== g.id) : [...prev, g.id])}
                      className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${sel ? 'border-indigo-500 bg-indigo-500 text-white' : 'border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300'}`}>
                      {g.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-5">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" checked={randomizeQ} onChange={(e) => setRandomizeQ(e.target.checked)} className="accent-indigo-600 w-4 h-4" />
              <span className="text-sm text-slate-700 dark:text-slate-300">Savollarni aralash</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" checked={randomizeO} onChange={(e) => setRandomizeO(e.target.checked)} className="accent-indigo-600 w-4 h-4" />
              <span className="text-sm text-slate-700 dark:text-slate-300">Variantlarni aralash</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" checked={showAnswersToStudent} onChange={(e) => setShowAnswersToStudent(e.target.checked)} className="accent-indigo-600 w-4 h-4" />
              <span className="text-sm text-slate-700 dark:text-slate-300">O'quvchiga javoblarni ko'rsat</span>
            </label>
          </div>
        </div>

        {/* Questions */}
        <div className="space-y-4 mb-5">
          {questions.map((q, qi) => (
            <div key={q._key} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{qi + 1}-savol</span>
                <div className="flex items-center gap-2">
                  <input type="number" min={1} max={10} value={q.points} onChange={(e) => updateQ(q._key, 'points', Number(e.target.value))} className="input w-16 text-center text-sm py-1" />
                  <span className="text-xs text-slate-400">ball</span>
                  {questions.length > 1 && (
                    <button type="button" onClick={() => removeQ(q._key)} className="text-red-400 hover:text-red-600 p-1">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  )}
                </div>
              </div>
              <textarea className="input resize-none h-20 mb-3" value={q.text} onChange={(e) => updateQ(q._key, 'text', e.target.value)} placeholder="Savol matni..." required />
              <div className="space-y-2">
                {q.options.map((opt, oi) => (
                  <div key={oi} className="flex items-center gap-2">
                    <input type="radio" name={`correct-${q._key}`} checked={opt.isCorrect} onChange={() => updateOpt(q._key, oi, 'isCorrect', true)} className="accent-indigo-600 w-4 h-4 shrink-0" />
                    <input className={`input flex-1 text-sm ${opt.isCorrect ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20' : ''}`} value={opt.text} onChange={(e) => updateOpt(q._key, oi, 'text', e.target.value)} placeholder={`${String.fromCharCode(65 + oi)} variant`} />
                    {q.options.length > 2 && (
                      <button type="button" onClick={() => removeOpt(q._key, oi)} className="text-slate-300 hover:text-red-500 p-1 shrink-0">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    )}
                  </div>
                ))}
                {q.options.length < 6 && <button type="button" onClick={() => addOpt(q._key)} className="text-xs text-indigo-600 hover:text-indigo-700 mt-1">+ Variant qo'shish</button>}
              </div>
            </div>
          ))}
        </div>
        <div className="flex gap-3 mb-6">
          <button type="button" onClick={addQ} className="btn-secondary text-sm">+ Savol qo'shish <span className="text-slate-400">({questions.length} ta)</span></button>
        </div>

        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? 'Saqlanmoqda...' : 'Saqlash'}</button>
          <Link href="/admin/tests" className="btn-secondary text-center px-6">Bekor</Link>
        </div>
      </form>
    </div>
  );
}
