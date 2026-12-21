'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';

const newQuestion = () => ({
  _key: Date.now() + Math.random(),
  text: '',
  imageUrl: '',
  points: 1,
  options: [
    { text: '', isCorrect: true },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
  ],
});

export default function CreateTestPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'manual';

  const [tab, setTab] = useState(initialTab);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Meta
  const [meta, setMeta] = useState({ title: '', testLogin: '', testPassword: '', duration: 30 });
  const [access, setAccess] = useState({ isPublic: true, groupIds: [] });
  const [showAnswersToStudent, setShowAnswersToStudent] = useState(false);
  const [randomizeQ, setRandomizeQ] = useState(true);
  const [randomizeO, setRandomizeO] = useState(false);
  const [questionsPerAttempt, setQuestionsPerAttempt] = useState('');

  // Manual
  const [questions, setQuestions] = useState([newQuestion()]);

  // DOCX
  const [docxFile, setDocxFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const fileRef = useRef();

  // Text
  const [rawText, setRawText] = useState('');
  const [textPreview, setTextPreview] = useState(null);

  useEffect(() => {
    api.get('/api/groups').then(({ data }) => setGroups(data)).catch(() => {});
  }, []);

  // ---- Manual helpers ----
  const addQuestion = () => setQuestions((prev) => [...prev, newQuestion()]);
  const removeQuestion = (key) => setQuestions((prev) => prev.filter((q) => q._key !== key));
  const updateQuestion = (key, field, val) =>
    setQuestions((prev) => prev.map((q) => q._key === key ? { ...q, [field]: val } : q));
  const updateOption = (qKey, idx, field, val) =>
    setQuestions((prev) => prev.map((q) => {
      if (q._key !== qKey) return q;
      const opts = q.options.map((o, i) => {
        if (field === 'isCorrect') return { ...o, isCorrect: i === idx };
        return i === idx ? { ...o, [field]: val } : o;
      });
      return { ...q, options: opts };
    }));
  const addOption = (qKey) =>
    setQuestions((prev) => prev.map((q) => q._key === qKey ? { ...q, options: [...q.options, { text: '', isCorrect: false }] } : q));
  const removeOption = (qKey, idx) =>
    setQuestions((prev) => prev.map((q) => {
      if (q._key !== qKey) return q;
      const opts = q.options.filter((_, i) => i !== idx);
      if (!opts.some((o) => o.isCorrect) && opts.length) opts[0].isCorrect = true;
      return { ...q, options: opts };
    }));

  // ---- DOCX preview ----
  const handleDocxChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocxFile(file);
    setPreview(null);
    setPreviewLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/api/tests/upload-preview', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setPreview(data);
    } catch (err) { setError(err.message); }
    setPreviewLoading(false);
  };

  const handleTextPreview = async () => {
    if (!rawText.trim()) return;
    setPreviewLoading(true); setError('');
    try {
      const { data } = await api.post('/api/tests/parse-preview', { text: rawText });
      setTextPreview(data);
    } catch (err) { setError(err.message); }
    setPreviewLoading(false);
  };

  // ---- Build payload ----
  const buildPayload = (overrideQuestions) => ({
    ...meta,
    duration: Number(meta.duration) || 30,
    isPublic: access.isPublic,
    groupIds: access.groupIds,
    showAnswersToStudent,
    randomizeQuestions: randomizeQ,
    randomizeOptions: randomizeO,
    questionsPerAttempt: questionsPerAttempt ? Number(questionsPerAttempt) : null,
    questions: overrideQuestions,
  });

  const validateMeta = () => {
    if (!meta.title.trim()) return 'Test sarlavhasi kiritilmagan';
    if (!meta.testLogin.trim()) return 'Test login kiritilmagan';
    if (!meta.testPassword.trim()) return 'Test paroli kiritilmagan';
    return null;
  };

  // ---- Submit ----
  const submitManual = async (e) => {
    e.preventDefault();
    const metaErr = validateMeta();
    if (metaErr) { setError(metaErr); return; }
    if (questions.length === 0) { setError("Kamida 1 ta savol bo'lishi kerak"); return; }
    for (let i = 0; i < questions.length; i++) {
      if (!questions[i].text.trim()) { setError(`${i + 1}-savol matni bo'sh`); return; }
      if (!questions[i].options.some((o) => o.isCorrect)) { setError(`${i + 1}-savol uchun to'g'ri javob belgilanmagan`); return; }
    }
    setLoading(true); setError('');
    try {
      const qs = questions.map((q, i) => ({ id: i + 1, text: q.text, imageUrl: q.imageUrl || '', points: Number(q.points) || 1, options: q.options.map((o) => ({ text: o.text, isCorrect: o.isCorrect, imageUrl: '' })) }));
      await api.post('/api/tests/manual', buildPayload(qs));
      router.push('/admin/tests');
    } catch (err) { setError(err.message); }
    setLoading(false);
  };

  const submitDocx = async (e) => {
    e.preventDefault();
    const metaErr = validateMeta();
    if (metaErr) { setError(metaErr); return; }
    if (!docxFile) { setError('Word fayl tanlanmagan'); return; }
    setLoading(true); setError('');
    try {
      const fd = new FormData();
      fd.append('file', docxFile);
      Object.entries(meta).forEach(([k, v]) => fd.append(k, v));
      fd.append('isPublic', String(access.isPublic));
      access.groupIds.forEach((gid) => fd.append('groupIds', gid));
      fd.append('showAnswersToStudent', String(showAnswersToStudent));
      fd.append('randomizeQuestions', String(randomizeQ));
      fd.append('randomizeOptions', String(randomizeO));
      if (questionsPerAttempt) fd.append('questionsPerAttempt', questionsPerAttempt);
      await api.post('/api/tests/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      router.push('/admin/tests');
    } catch (err) { setError(err.message); }
    setLoading(false);
  };

  const submitText = async (e) => {
    e.preventDefault();
    const metaErr = validateMeta();
    if (metaErr) { setError(metaErr); return; }
    if (!rawText.trim()) { setError('Matn kiritilmagan'); return; }
    setLoading(true); setError('');
    try {
      await api.post('/api/tests/parse-text', { ...buildPayload([]), text: rawText });
      router.push('/admin/tests');
    } catch (err) { setError(err.message); }
    setLoading(false);
  };

  const TABS = [
    { id: 'manual', label: '✏️ Qo\'lda', icon: '✏️' },
    { id: 'docx', label: '📂 Word import', icon: '📂' },
    { id: 'text', label: '📋 Matn', icon: '📋' },
  ];

  const MetaForm = () => (
    <div className="card p-5 mb-5">
      <h2 className="font-semibold text-slate-900 dark:text-white mb-4">Test ma'lumotlari</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Sarlavha *</label>
          <input className="input" placeholder="Matematika 7-sinf" value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Test login * <span className="text-slate-400 font-normal">(kirish kodi)</span></label>
          <input className="input font-mono" placeholder="math7" value={meta.testLogin} onChange={(e) => setMeta({ ...meta, testLogin: e.target.value })} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Test paroli *</label>
          <input className="input" placeholder="••••••" value={meta.testPassword} onChange={(e) => setMeta({ ...meta, testPassword: e.target.value })} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Davomiylik (daqiqa)</label>
          <input className="input" type="number" min={5} max={300} value={meta.duration} onChange={(e) => setMeta({ ...meta, duration: e.target.value })} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Har urinishda savollar soni</label>
          <input className="input" type="number" min={1} placeholder="Hammasi" value={questionsPerAttempt} onChange={(e) => setQuestionsPerAttempt(e.target.value)} />
        </div>
      </div>

      {/* Kirish turi */}
      <div className="mt-4">
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Kirish turi</label>
        <div className="flex gap-3 flex-wrap">
          <label className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 cursor-pointer transition-colors ${access.isPublic ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30' : 'border-slate-200 dark:border-slate-600'}`}>
            <input type="radio" checked={access.isPublic} onChange={() => setAccess({ ...access, isPublic: true })} className="accent-indigo-600" />
            <span className="text-sm font-medium text-slate-900 dark:text-white">🌐 Umumiy</span>
          </label>
          <label className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 cursor-pointer transition-colors ${!access.isPublic ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30' : 'border-slate-200 dark:border-slate-600'}`}>
            <input type="radio" checked={!access.isPublic} onChange={() => setAccess({ ...access, isPublic: false })} className="accent-indigo-600" />
            <span className="text-sm font-medium text-slate-900 dark:text-white">🔒 Faqat guruh</span>
          </label>
        </div>

        {groups.length > 0 && (
          <div className="mt-3">
            <label className="block text-sm text-slate-600 dark:text-slate-400 mb-2">Guruhlar {!access.isPublic && <span className="text-red-500">*</span>}</label>
            <div className="flex flex-wrap gap-2">
              {groups.map((g) => {
                const sel = access.groupIds.includes(g.id);
                return (
                  <button key={g.id} type="button"
                    onClick={() => setAccess((prev) => ({ ...prev, groupIds: sel ? prev.groupIds.filter((id) => id !== g.id) : [...prev.groupIds, g.id] }))}
                    className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${sel ? 'border-indigo-500 bg-indigo-500 text-white' : 'border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-indigo-400'}`}>
                    {g.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Qo'shimcha sozlamalar */}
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
  );

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/tests" className="text-slate-400 hover:text-slate-600">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Yangi test</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-6">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => { setTab(t.id); setError(''); }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${tab === t.id ? 'bg-white dark:bg-slate-700 shadow text-indigo-600' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-lg px-4 py-3 text-sm mb-5">
          {error}
        </div>
      )}

      {/* MANUAL */}
      {tab === 'manual' && (
        <form onSubmit={submitManual}>
          <MetaForm />
          <div className="space-y-4 mb-5">
            {questions.map((q, qi) => (
              <div key={q._key} className="card p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{qi + 1}-savol</span>
                  <div className="flex items-center gap-2">
                    <input type="number" min={1} max={10} value={q.points} onChange={(e) => updateQuestion(q._key, 'points', Number(e.target.value))}
                      className="input w-16 text-center text-sm py-1" title="Ball" />
                    <span className="text-xs text-slate-400">ball</span>
                    {questions.length > 1 && (
                      <button type="button" onClick={() => removeQuestion(q._key)} className="text-red-400 hover:text-red-600 p-1">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    )}
                  </div>
                </div>
                <textarea className="input resize-none h-20 mb-3" placeholder="Savol matni..." value={q.text} onChange={(e) => updateQuestion(q._key, 'text', e.target.value)} required />
                <div className="space-y-2">
                  {q.options.map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input type="radio" name={`correct-${q._key}`} checked={opt.isCorrect} onChange={() => updateOption(q._key, oi, 'isCorrect', true)}
                        className="accent-indigo-600 w-4 h-4 shrink-0" />
                      <input className={`input flex-1 text-sm ${opt.isCorrect ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20' : ''}`}
                        placeholder={`${String.fromCharCode(65 + oi)} variant`} value={opt.text}
                        onChange={(e) => updateOption(q._key, oi, 'text', e.target.value)} />
                      {q.options.length > 2 && (
                        <button type="button" onClick={() => removeOption(q._key, oi)} className="text-slate-300 hover:text-red-500 p-1 shrink-0">
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      )}
                    </div>
                  ))}
                  {q.options.length < 6 && (
                    <button type="button" onClick={() => addOption(q._key)} className="text-xs text-indigo-600 hover:text-indigo-700 mt-1">+ Variant qo'shish</button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-3 mb-6">
            <button type="button" onClick={addQuestion} className="btn-secondary text-sm flex items-center gap-2">
              <span>+</span> Savol qo'shish <span className="text-slate-400">({questions.length} ta)</span>
            </button>
          </div>
          <button type="submit" className="btn-primary w-full" disabled={loading}>{loading ? 'Saqlanmoqda...' : 'Testni saqlash'}</button>
        </form>
      )}

      {/* DOCX */}
      {tab === 'docx' && (
        <form onSubmit={submitDocx}>
          <MetaForm />
          <div className="card p-5 mb-5">
            <h2 className="font-semibold text-slate-900 dark:text-white mb-3">Word fayl yuklash</h2>
            <div
              className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-400 transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              <input ref={fileRef} type="file" accept=".docx,.docm" className="hidden" onChange={handleDocxChange} />
              {docxFile ? (
                <div>
                  <div className="text-4xl mb-2">📄</div>
                  <div className="font-medium text-slate-900 dark:text-white">{docxFile.name}</div>
                  <div className="text-xs text-slate-400 mt-1">{(docxFile.size / 1024).toFixed(1)} KB</div>
                </div>
              ) : (
                <div>
                  <div className="text-4xl mb-3">📂</div>
                  <div className="text-slate-600 dark:text-slate-400">Word faylni bu yerga tashlang yoki bosing</div>
                  <div className="text-xs text-slate-400 mt-1">.docx, .docm — max 25 MB</div>
                </div>
              )}
            </div>

            {previewLoading && <div className="mt-4 text-center text-slate-500 text-sm">Fayl tahlil qilinmoqda...</div>}
            {preview && (
              <div className="mt-4 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700 rounded-lg px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
                ✅ {preview.questions?.length || 0} ta savol topildi
                {preview.readingText && <span className="ml-2">• Reading text bor</span>}
              </div>
            )}
          </div>
          <button type="submit" className="btn-primary w-full" disabled={loading || !docxFile}>{loading ? 'Yuklanmoqda...' : 'Testni saqlash'}</button>
        </form>
      )}

      {/* TEXT */}
      {tab === 'text' && (
        <form onSubmit={submitText}>
          <MetaForm />
          <div className="card p-5 mb-5">
            <h2 className="font-semibold text-slate-900 dark:text-white mb-3">Matn kiritish</h2>
            <p className="text-xs text-slate-500 mb-3">Format: <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">1. Savol matni{'\n'}A) Javob 1*{'\n'}B) Javob 2</code> (* = to'g'ri javob)</p>
            <textarea className="input resize-none h-64 font-mono text-sm" placeholder={'1. 2+2=?\nA) 3\nB) 4*\nC) 5\nD) 6'} value={rawText} onChange={(e) => setRawText(e.target.value)} />
            <div className="flex gap-3 mt-3">
              <button type="button" onClick={handleTextPreview} className="btn-secondary text-sm" disabled={previewLoading}>
                {previewLoading ? 'Tahlil...' : '👁 Ko\'rib chiqish'}
              </button>
            </div>
            {textPreview && (
              <div className="mt-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700 rounded-lg px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
                ✅ {textPreview.questions?.length || 0} ta savol topildi
              </div>
            )}
          </div>
          <button type="submit" className="btn-primary w-full" disabled={loading}>{loading ? 'Saqlanmoqda...' : 'Testni saqlash'}</button>
        </form>
      )}
    </div>
  );
}
