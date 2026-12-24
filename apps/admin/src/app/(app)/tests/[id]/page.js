'use client';
import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';
import { ChevronLeft, Plus, X, Globe, Lock, ImagePlus, FileText, Upload, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Input';
import { cn } from '@/lib/utils';

const newOption = () => ({ text: '', isCorrect: false, imageUrl: '' });

export default function EditTestPage() {
  const { id } = useParams();
  const router = useRouter();
  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [groups, setGroups] = useState([]);

  const imgInputRef = useRef();
  const imgUploadCtx = useRef(null);
  const [imgUploading, setImgUploading] = useState(false);

  const solutionInputRef = useRef();
  const [solutionUrl, setSolutionUrl] = useState('');
  const [solutionUploading, setSolutionUploading] = useState(false);

  const handleSolutionUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSolutionUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post(`/api/tests/${id}/upload-solution`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSolutionUrl(data.url);
    } catch (err) { setError('Fayl yuklanmadi: ' + (err.response?.data?.message || err.message)); }
    setSolutionUploading(false);
  };

  const handleSolutionRemove = async () => {
    if (!confirm('Yechim hujjatini o\'chirishni tasdiqlaysizmi?')) return;
    try {
      await api.delete(`/api/tests/${id}/solution`);
      setSolutionUrl('');
    } catch (err) { setError('O\'chirib bo\'lmadi: ' + (err.response?.data?.message || err.message)); }
  };

  const handleImgUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !imgUploadCtx.current) return;
    const { key } = imgUploadCtx.current;
    setImgUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/api/tests/upload-image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      updateQ(key, 'imageUrl', data.url);
    } catch (err) { setError('Rasm yuklanmadi: ' + (err.response?.data?.message || err.message)); }
    setImgUploading(false);
    imgUploadCtx.current = null;
  };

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
        setSolutionUrl(t.solutionFileUrl || '');
        setGroups(groupsRes.data);
      } catch { setError('Test yuklanmadi'); }
      setLoading(false);
    };
    fetchAll();
  }, [id]);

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
      router.push('/tests');
    } catch (err) { setError(err.message); }
    setSaving(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-[var(--color-fg-muted)]">Yuklanmoqda...</div>;
  if (!test) return <div className="text-center py-16 text-[var(--color-danger)]">{error || 'Test topilmadi'}</div>;

  return (
    <div className="max-w-4xl mx-auto">
      <input ref={imgInputRef} type="file" accept="image/*" className="hidden" onChange={handleImgUpload} />
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/tests"
          className="flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] shadow-[var(--shadow-xs)] transition-colors"
        >
          <ChevronLeft size={16} />
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Testni tahrirlash</h1>
      </div>

      {error && (
        <div className="bg-[var(--color-danger-bg)] border border-[var(--color-danger)] text-[var(--color-danger)] rounded-lg px-4 py-3 text-sm mb-5">
          {error}
        </div>
      )}

      <form onSubmit={handleSave}>
        <Card className="mb-5">
          <h2 className="font-semibold mb-4">Test ma'lumotlari</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Field label="Sarlavha">
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
              </Field>
            </div>
            <Field label="Test login">
              <Input className="font-mono" value={testLogin} onChange={(e) => setTestLogin(e.target.value)} required />
            </Field>
            <Field label="Test paroli">
              <Input type="password" value={testPassword} onChange={(e) => setTestPassword(e.target.value)} required />
            </Field>
            <Field label="Davomiylik (daqiqa)">
              <Input type="number" min={5} max={300} value={duration} onChange={(e) => setDuration(e.target.value)} />
            </Field>
            <Field label="Har urinishda savollar soni">
              <Input type="number" min={1} placeholder="Hammasi" value={questionsPerAttempt} onChange={(e) => setQuestionsPerAttempt(e.target.value)} />
            </Field>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium text-[var(--color-fg)] mb-2">Kirish turi</label>
            <div className="flex gap-3 flex-wrap">
              {[{ val: true, label: 'Umumiy', Icon: Globe }, { val: false, label: 'Faqat guruh', Icon: Lock }].map(({ val, label, Icon }) => (
                <label
                  key={String(val)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 cursor-pointer transition-colors',
                    isPublic === val
                      ? 'border-[var(--color-accent)] bg-zinc-100'
                      : 'border-[var(--color-border)]'
                  )}
                >
                  <input type="radio" checked={isPublic === val} onChange={() => setIsPublic(val)} className="accent-zinc-900" />
                  <Icon size={13} />
                  <span className="text-sm font-medium">{label}</span>
                </label>
              ))}
            </div>
            {groups.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {groups.map((g) => {
                  const sel = groupIds.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGroupIds((prev) => sel ? prev.filter((x) => x !== g.id) : [...prev, g.id])}
                      className={cn(
                        'px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors',
                        sel
                          ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white'
                          : 'border-[var(--color-border)] text-[var(--color-fg)] hover:border-[var(--color-accent)]'
                      )}
                    >
                      {g.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-5">
            {[
              { checked: randomizeQ, onChange: (v) => setRandomizeQ(v), label: "Savollarni aralash" },
              { checked: randomizeO, onChange: (v) => setRandomizeO(v), label: "Variantlarni aralash" },
              { checked: showAnswersToStudent, onChange: (v) => setShowAnswersToStudent(v), label: "O'quvchiga javoblarni ko'rsat" },
            ].map(({ checked, onChange, label }) => (
              <label key={label} className="flex items-center gap-2 cursor-pointer select-none">
                <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-zinc-900 w-4 h-4" />
                <span className="text-sm text-[var(--color-fg)]">{label}</span>
              </label>
            ))}
          </div>
        </Card>

        <div className="flex flex-col gap-4 mb-5">
          {questions.map((q, qi) => (
            <Card key={q._key}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-[var(--color-fg)]">{qi + 1}-savol</span>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={q.points}
                    onChange={(e) => updateQ(q._key, 'points', Number(e.target.value))}
                    className="w-16 text-center text-sm"
                  />
                  <span className="text-xs text-[var(--color-fg-muted)]">ball</span>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeQ(q._key)}
                      className="text-[var(--color-danger)] hover:opacity-70 p-1 transition-opacity"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
              <Textarea
                className="resize-none h-20 mb-2"
                value={q.text}
                onChange={(e) => updateQ(q._key, 'text', e.target.value)}
                placeholder="Savol matni..."
                required
              />
              <div className="mb-3">
                {q.imageUrl ? (
                  <div className="relative inline-block">
                    <img src={(q.imageUrl || '').replace(/^http:\/\//i, 'https://')} alt="" className="rounded-lg max-h-40 object-contain border border-[var(--color-border)]" />
                    <button type="button" onClick={() => updateQ(q._key, 'imageUrl', '')}
                      className="absolute -top-2 -right-2 bg-[var(--color-danger)] text-white rounded-full w-5 h-5 flex items-center justify-center hover:opacity-80 transition-opacity">
                      <X size={10} />
                    </button>
                  </div>
                ) : (
                  <button type="button"
                    onClick={() => { imgUploadCtx.current = { key: q._key }; imgInputRef.current.click(); }}
                    disabled={imgUploading}
                    className="text-xs text-[var(--color-fg-muted)] border border-dashed border-[var(--color-border)] px-3 py-1.5 rounded-lg hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] flex items-center gap-1.5 transition-colors disabled:opacity-50">
                    <ImagePlus size={12} /> Rasm qo'shish
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-2">
                {q.options.map((opt, oi) => (
                  <div key={oi} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`correct-${q._key}`}
                      checked={opt.isCorrect}
                      onChange={() => updateOpt(q._key, oi, 'isCorrect', true)}
                      className="accent-zinc-900 w-4 h-4 shrink-0"
                    />
                    <Input
                      className={cn('flex-1 text-sm', opt.isCorrect && 'border-[var(--color-accent)] bg-zinc-100')}
                      value={opt.text}
                      onChange={(e) => updateOpt(q._key, oi, 'text', e.target.value)}
                      placeholder={`${String.fromCharCode(65 + oi)} variant`}
                    />
                    {q.options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOpt(q._key, oi)}
                        className="text-[var(--color-fg-subtle)] hover:text-[var(--color-danger)] p-1 shrink-0 transition-colors"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                ))}
                {q.options.length < 6 && (
                  <button
                    type="button"
                    onClick={() => addOpt(q._key)}
                    className="text-xs text-[var(--color-accent)] hover:opacity-70 mt-1 text-left transition-opacity"
                  >
                    + Variant qo'shish
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>

        <div className="flex gap-3 mb-6">
          <Button type="button" variant="secondary" onClick={addQ}>
            <Plus size={14} /> Savol qo'shish
            <span className="text-[var(--color-fg-muted)]">({questions.length} ta)</span>
          </Button>
        </div>

        <Card className="mb-5">
          <div className="flex items-center gap-2 mb-3">
            <FileText size={15} className="text-[var(--color-fg-muted)]" />
            <h2 className="font-semibold">Yechim hujjati</h2>
            <span className="text-xs text-[var(--color-fg-muted)] ml-1">— o'quvchi natijasida ko'radi</span>
          </div>
          <input ref={solutionInputRef} type="file" accept=".pdf,.docx,.docm,.doc" className="hidden" onChange={handleSolutionUpload} />
          {solutionUrl ? (
            <div className="flex items-center gap-3 p-3 bg-[var(--color-bg-subtle)] rounded-lg border border-[var(--color-border)]">
              <FileText size={20} className={cn(solutionUrl.endsWith('.pdf') ? 'text-red-500' : 'text-blue-500')} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-[var(--color-fg)] truncate">
                  {solutionUrl.split('/').pop()}
                </div>
                <a href={solutionUrl.replace(/^http:\/\//i, 'https://')} target="_blank" rel="noopener noreferrer"
                  className="text-xs text-[var(--color-accent)] hover:underline">
                  Ko'rish / yuklab olish
                </a>
              </div>
              <button type="button" onClick={handleSolutionRemove}
                className="text-[var(--color-danger)] hover:opacity-70 p-1.5 transition-opacity shrink-0">
                <Trash2 size={15} />
              </button>
            </div>
          ) : (
            <button type="button"
              onClick={() => solutionInputRef.current?.click()}
              disabled={solutionUploading}
              className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-[var(--color-border)] rounded-lg text-sm text-[var(--color-fg-muted)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] transition-colors disabled:opacity-50 w-full justify-center">
              <Upload size={16} />
              {solutionUploading ? 'Yuklanmoqda...' : 'PDF yoki Word faylini yuklang'}
            </button>
          )}
        </Card>

        <div className="flex gap-3">
          <Button type="submit" size="lg" className="flex-1" loading={saving}>Saqlash</Button>
          <Link href="/tests">
            <Button type="button" variant="secondary" size="lg">Bekor</Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
