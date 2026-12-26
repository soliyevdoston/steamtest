'use client';
import { useEffect, useState, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';
import { ChevronLeft, Plus, X, Eye, PenLine, FolderOpen, ClipboardList, Globe, Lock, CheckCircle2, FileText, AlertTriangle, ChevronDown, ChevronUp, KeyRound, Check, ImagePlus, Sparkles, ScanText, ListChecks, BrainCircuit } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Input';
import { cn } from '@/lib/utils';

let _qKeyCounter = 0;

function KeySection({ docxQuestions, keyInput, setKeyInput, keyMsg, setKeyMsg, applyKeys }) {
  const withKey = docxQuestions.filter((q) => q.options.some((o) => o.isCorrect)).length;
  const withoutKey = docxQuestions.length - withKey;
  return (
    <Card className="mb-5 border-amber-200 bg-amber-50/50 dark:bg-amber-900/10 dark:border-amber-800">
      <div className="flex items-center gap-2 mb-3">
        <KeyRound size={15} className="text-amber-600" />
        <h3 className="font-semibold text-sm text-amber-900 dark:text-amber-300">Kalit kiritish</h3>
        <span className={cn('ml-auto text-xs font-medium', withoutKey > 0 ? 'text-amber-600' : 'text-green-600')}>
          {withKey}/{docxQuestions.length} ta belgilandi
        </span>
      </div>
      <p className="text-xs text-[var(--color-fg-muted)] mb-2">
        Formatlar: <code className="bg-[var(--color-bg-muted)] px-1 rounded">1A 2C 3B 4D</code> yoki{' '}
        <code className="bg-[var(--color-bg-muted)] px-1 rounded">1-A 2-C 3-B</code> yoki{' '}
        <code className="bg-[var(--color-bg-muted)] px-1 rounded">ACBD...</code>
      </p>
      <div className="flex gap-2">
        <Textarea
          className="resize-none h-16 font-mono text-sm flex-1"
          placeholder="1A 2C 3B 4D 5A 6B 7C 8D..."
          value={keyInput}
          onChange={(e) => { setKeyInput(e.target.value); setKeyMsg(''); }}
        />
        <Button type="button" size="sm" className="self-start mt-0.5 shrink-0" onClick={applyKeys}>
          <Check size={13} /> Qo'llash
        </Button>
      </div>
      {keyMsg && (
        <p className={cn('text-xs mt-2', keyMsg.includes('xato') ? 'text-red-500' : 'text-green-600')}>
          {keyMsg}
        </p>
      )}
    </Card>
  );
}

const newQuestion = () => ({
  _key: ++_qKeyCounter,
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

function MetaForm({ meta, setMeta, access, setAccess, showAnswersToStudent, setShowAnswersToStudent, randomizeQ, setRandomizeQ, randomizeO, setRandomizeO, questionsPerAttempt, setQuestionsPerAttempt, groups }) {
  return (
    <Card className="mb-5">
      <h2 className="font-semibold mb-4">Test ma'lumotlari</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Field label="Sarlavha *">
            <Input placeholder="Matematika 7-sinf" value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} required />
          </Field>
        </div>
        <Field label="Test login * (kirish kodi)">
          <Input className="font-mono" placeholder="math7" value={meta.testLogin} onChange={(e) => setMeta({ ...meta, testLogin: e.target.value })} required />
        </Field>
        <Field label="Test paroli *">
          <Input type="password" placeholder="••••••" value={meta.testPassword} onChange={(e) => setMeta({ ...meta, testPassword: e.target.value })} required />
        </Field>
        <Field label="Davomiylik (daqiqa)">
          <Input type="number" min={5} max={300} value={meta.duration} onChange={(e) => setMeta({ ...meta, duration: e.target.value })} />
        </Field>
        <Field label="Har urinishda savollar soni">
          <Input type="number" min={1} placeholder="Hammasi" value={questionsPerAttempt} onChange={(e) => setQuestionsPerAttempt(e.target.value)} />
        </Field>
      </div>
      <div className="mt-4">
        <label className="block text-sm font-medium text-[var(--color-fg)] mb-2">Kirish turi</label>
        <div className="flex gap-3 flex-wrap">
          {[{ val: true, label: 'Umumiy', Icon: Globe }, { val: false, label: 'Faqat guruh', Icon: Lock }].map(({ val, label, Icon }) => (
            <label key={String(val)} className={cn('flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 cursor-pointer transition-colors', access.isPublic === val ? 'border-[var(--color-accent)] bg-zinc-100' : 'border-[var(--color-border)]')}>
              <input type="radio" checked={access.isPublic === val} onChange={() => setAccess({ ...access, isPublic: val })} className="accent-zinc-900" />
              <Icon size={13} />
              <span className="text-sm font-medium">{label}</span>
            </label>
          ))}
        </div>
        {groups.length > 0 && (
          <div className="mt-3">
            <label className="block text-sm text-[var(--color-fg-muted)] mb-2">
              Guruhlar {!access.isPublic && <span className="text-[var(--color-danger)]">*</span>}
            </label>
            <div className="flex flex-wrap gap-2">
              {groups.map((g) => {
                const sel = access.groupIds.includes(g.id);
                return (
                  <button key={g.id} type="button"
                    onClick={() => setAccess((prev) => ({ ...prev, groupIds: sel ? prev.groupIds.filter((x) => x !== g.id) : [...prev.groupIds, g.id] }))}
                    className={cn('px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors', sel ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white' : 'border-[var(--color-border)] text-[var(--color-fg)] hover:border-[var(--color-accent)]')}>
                    {g.name}
                  </button>
                );
              })}
            </div>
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
  );
}

function CreateTestContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') || 'manual';

  const [tab, setTab] = useState(initialTab);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [meta, setMeta] = useState({ title: '', testLogin: '', testPassword: '', duration: 30 });
  const [access, setAccess] = useState({ isPublic: true, groupIds: [] });
  const [showAnswersToStudent, setShowAnswersToStudent] = useState(false);
  const [randomizeQ, setRandomizeQ] = useState(true);
  const [randomizeO, setRandomizeO] = useState(false);
  const [questionsPerAttempt, setQuestionsPerAttempt] = useState('');

  const [questions, setQuestions] = useState([newQuestion()]);

  const [docxFile, setDocxFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const fileRef = useRef();
  const imgInputRef = useRef();
  const imgUploadCtx = useRef(null); // {fn, key} — which question to update
  const [imgUploading, setImgUploading] = useState(false);

  const [rawText, setRawText] = useState('');
  const [textPreview, setTextPreview] = useState(null);

  // Parsed questions (docx/text tab) — editable cards
  const [docxQuestions, setDocxQuestions] = useState([]);

  // Answer key input
  const [keyInput, setKeyInput] = useState('');
  const [keyMsg, setKeyMsg] = useState('');

  const updateDQ = (key, field, val) =>
    setDocxQuestions((prev) => prev.map((q) => q._key === key ? { ...q, [field]: val } : q));
  const updateDO = (qKey, idx, field, val) =>
    setDocxQuestions((prev) => prev.map((q) => {
      if (q._key !== qKey) return q;
      const opts = q.options.map((o, i) => {
        if (field === 'isCorrect') return { ...o, isCorrect: i === idx };
        return i === idx ? { ...o, [field]: val } : o;
      });
      return { ...q, options: opts };
    }));
  const removeDQ = (key) => setDocxQuestions((prev) => prev.filter((q) => q._key !== key));
  const addDO = (key) =>
    setDocxQuestions((prev) => prev.map((q) => q._key === key ? { ...q, options: [...q.options, { text: '', isCorrect: false }] } : q));
  const removeDO = (qKey, idx) =>
    setDocxQuestions((prev) => prev.map((q) => {
      if (q._key !== qKey) return q;
      const opts = q.options.filter((_, i) => i !== idx);
      if (!opts.some((o) => o.isCorrect) && opts.length) opts[0].isCorrect = true;
      return { ...q, options: opts };
    }));

  const handleImgUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !imgUploadCtx.current) return;
    const { fn, key } = imgUploadCtx.current;
    setImgUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/api/tests/upload-image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      fn(key, 'imageUrl', data.url);
    } catch (err) { setError('Rasm yuklanmadi: ' + (err.response?.data?.message || err.message)); }
    setImgUploading(false);
    imgUploadCtx.current = null;
  };

  const handlePasteImage = async (e, fn, key) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((it) => it.type.startsWith('image/'));
    if (!imgItem) return;
    e.preventDefault();
    const file = imgItem.getAsFile();
    if (!file) return;
    setImgUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/api/tests/upload-image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      fn(key, 'imageUrl', data.url);
    } catch (err) { setError('Rasm yuklanmadi: ' + (err.response?.data?.message || err.message)); }
    setImgUploading(false);
  };

  useEffect(() => {
    api.get('/api/groups').then(({ data }) => setGroups(data)).catch(() => {});
  }, []);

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

  const validateQuestion = (q, allQuestions, idx) => {
    const issues = [];
    const opts = Array.isArray(q.options) ? q.options : [];

    // Savol matni
    if (!q.text || q.text.trim().length < 3) issues.push("Savol matni juda qisqa yoki bo'sh");
    else if (q.text.trim().length < 8) issues.push('Savol matni juda qisqa (ehtimol parsing xatosi)');

    // Variant soni
    if (opts.length < 2) issues.push('Variantlar topilmadi (kamida 2 ta kerak)');
    else if (opts.length < 4) issues.push(`Faqat ${opts.length} ta variant topildi`);

    // Bo'sh variant
    opts.forEach((o, i) => {
      if (!o.text?.trim()) issues.push(`${String.fromCharCode(65 + i)}) varianti bo'sh`);
      else if (o.text.trim().length < 2) issues.push(`${String.fromCharCode(65 + i)}) varianti juda qisqa`);
    });

    // To'g'ri javob
    const correctCount = opts.filter((o) => o.isCorrect).length;
    if (opts.length >= 2 && correctCount === 0) issues.push("To'g'ri javob belgilanmagan");
    if (correctCount > 1) issues.push(`${correctCount} ta variant to'g'ri deb belgilangan (ehtimol xato)`);

    // Takroriy variantlar
    const texts = opts.map((o) => o.text?.trim().toLowerCase()).filter(Boolean);
    const unique = new Set(texts);
    if (unique.size < texts.length) issues.push("Bir xil matnli variantlar bor (dublikat)");

    // Savol tartib bo'shlig'i
    if (idx > 0 && allQuestions[idx - 1]) {
      const prevId = allQuestions[idx - 1].id;
      if (q.id - prevId > 1) issues.push(`Savol raqamida bo'shliq: ${prevId} dan ${q.id} ga sakradi`);
    }

    // Variant matni savol ko'rinishida
    opts.forEach((o, i) => {
      if (/^\d+[\.\)]\s/.test(o.text?.trim() || ''))
        issues.push(`${String.fromCharCode(65 + i)}) variant matni savol ko'rinishida (parsing xatosi bo'lishi mumkin)`);
    });

    return issues;
  };

  const ParsePreviewResult = ({ data }) => {
    const [expanded, setExpanded] = useState(false);
    if (!data) return null;
    const questions = data.questions || [];
    const diagnosed = questions.map((q, i) => ({ num: i + 1, id: q.id, issues: validateQuestion(q, questions, i) }));
    const problematic = diagnosed.filter((d) => d.issues.length > 0);

    // Global tekshiruvlar
    const globalWarnings = [];
    if (questions.length > 0) {
      const correctLetters = questions.map((q) => (q.options || []).find((o) => o.isCorrect)?.text?.trim()).filter(Boolean);
      const freq = {};
      correctLetters.forEach((l) => { freq[l] = (freq[l] || 0) + 1; });
      const dominant = Object.entries(freq).sort((a, b) => b[1] - a[1])[0];
      if (dominant && dominant[1] / questions.length > 0.7)
        globalWarnings.push(`To'g'ri javoblarning ${Math.round(dominant[1] / questions.length * 100)}% i bir xil variant — kalit to'g'ri o'qilmagan bo'lishi mumkin`);
      if (questions.length < 3)
        globalWarnings.push("Juda kam savol topildi — fayl formatini tekshiring");
    }

    const hasProblems = problematic.length > 0 || globalWarnings.length > 0;

    return (
      <div className="mt-4 space-y-2">
        <div className={cn(
          'flex items-center justify-between gap-3 rounded-lg px-4 py-3 text-sm',
          hasProblems
            ? 'bg-amber-50 border border-amber-300 text-amber-800 dark:bg-amber-950/30 dark:border-amber-700 dark:text-amber-300'
            : 'bg-[var(--color-success-bg)] border border-[var(--color-success)] text-[var(--color-success)]'
        )}>
          <div className="flex items-center gap-2">
            {hasProblems
              ? <AlertTriangle size={14} className="shrink-0" />
              : <CheckCircle2 size={14} className="shrink-0" />}
            <span>
              <strong>{questions.length}</strong> ta savol topildi
              {data.readingText && <span className="ml-2 opacity-75">• Reading text bor</span>}
              {hasProblems && (
                <span className="ml-2">— <strong>{problematic.length}</strong> tasida muammo bor</span>
              )}
              {!hasProblems && <span className="ml-2 opacity-75">— hammasi to'g'ri</span>}
            </span>
          </div>
          {hasProblems && (
            <button type="button" onClick={() => setExpanded((v) => !v)} className="flex items-center gap-1 text-xs font-medium underline underline-offset-2 shrink-0">
              {expanded ? <><ChevronUp size={12} />Yopish</> : <><ChevronDown size={12} />Ko'rish</>}
            </button>
          )}
        </div>

        {hasProblems && expanded && (
          <div className="border border-[var(--color-border)] rounded-lg overflow-hidden text-sm">
            {globalWarnings.length > 0 && (
              <div className="bg-red-50 dark:bg-red-950/20 border-b border-[var(--color-border)] px-4 py-3 space-y-1.5">
                {globalWarnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-red-700 dark:text-red-400 font-medium">
                    <AlertTriangle size={12} className="shrink-0 mt-0.5" /> {w}
                  </div>
                ))}
              </div>
            )}
            {problematic.length > 0 && (
              <>
                <div className="bg-[var(--color-bg-subtle)] px-4 py-2 text-xs font-semibold text-[var(--color-fg-muted)] uppercase tracking-wide">
                  Muammoli savollar ({problematic.length} ta)
                </div>
                <div className="divide-y divide-[var(--color-border)] max-h-64 overflow-y-auto">
                  {problematic.map((d) => (
                    <div key={d.num} className="px-4 py-2.5 flex gap-3">
                      <span className="text-[var(--color-fg-muted)] shrink-0 w-14 text-xs pt-0.5">{d.num}-savol</span>
                      <div className="space-y-0.5">
                        {d.issues.map((issue, i) => (
                          <div key={i} className="flex items-start gap-1.5 text-amber-700 dark:text-amber-400">
                            <AlertTriangle size={11} className="shrink-0 mt-0.5" />
                            <span>{issue}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  // Parse key string → Map<questionNumber, letter>
  // Supports: "1A 2C 3B", "1-A 2-C", "1. A", "ACBD..." compact
  const parseKeyString = (str) => {
    const map = new Map();
    const src = str.replace(/\s*\n\s*/g, ' ').trim();
    // Pair formats: 1A  1a  1-A  1. A  1) A  1=A  1:A  (separator optional)
    const pairRe = /(\d{1,3})\s*[-.:)\s=]?\s*([A-Za-z])/g;
    let m;
    while ((m = pairRe.exec(src)) !== null) {
      const n = parseInt(m[1], 10);
      if (n >= 1) map.set(n, m[2].toUpperCase());
    }
    if (map.size > 0) return map;
    // Compact: "ACBDA..." — only letters, no digits
    const compact = src.replace(/\s+/g, '').toUpperCase();
    if (/^[A-Z]+$/.test(compact) && compact.length >= 2) {
      compact.split('').forEach((l, i) => map.set(i + 1, l));
    }
    return map;
  };

  const applyKeys = () => {
    if (!keyInput.trim() || docxQuestions.length === 0) return;
    const map = parseKeyString(keyInput);
    if (map.size === 0) { setKeyMsg('Format xato — qayta kiriting'); return; }
    let applied = 0;
    setDocxQuestions((prev) => prev.map((q, qi) => {
      const correctLetter = map.get(qi + 1);
      if (!correctLetter) return q;
      applied++;
      return {
        ...q,
        options: q.options.map((o, oi) => ({
          ...o,
          isCorrect: String.fromCharCode(65 + oi) === correctLetter,
        })),
      };
    }));
    setKeyMsg(`${map.size} ta kalit qo'llandi (${docxQuestions.length - map.size > 0 ? `${docxQuestions.length - map.size} ta savolda kalit yo'q` : 'hammasi belgilandi'})`);
  };

  const previewToCards = (qs) =>
    (qs || []).map((q, i) => ({
      _key: ++_qKeyCounter,
      id: q.id || i + 1,
      text: q.text || '',
      imageUrl: q.imageUrl || '',
      points: q.points || 1,
      options: (q.options || []).length > 0
        ? (q.options).map((o) => ({ text: o.text || '', isCorrect: Boolean(o.isCorrect), imageUrl: o.imageUrl || '' }))
        : [{ text: '', isCorrect: true, imageUrl: '' }, { text: '', isCorrect: false, imageUrl: '' }, { text: '', isCorrect: false, imageUrl: '' }, { text: '', isCorrect: false, imageUrl: '' }],
    }));

  const handleDocxChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocxFile(file);
    setPreview(null);
    setDocxQuestions([]);
    setPreviewLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/api/tests/upload-preview', fd, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 300000 });
      setPreview(data);
      if (data.questions?.length > 0) setDocxQuestions(previewToCards(data.questions));
    } catch (err) { setError(err.message); }
    setPreviewLoading(false);
  };

  const handleTextPreview = async () => {
    if (!rawText.trim()) return;
    setPreviewLoading(true); setError('');
    try {
      const { data } = await api.post('/api/tests/parse-preview', { text: rawText });
      setTextPreview(data);
      if (data.questions?.length > 0) setDocxQuestions(previewToCards(data.questions));
    } catch (err) { setError(err.message); }
    setPreviewLoading(false);
  };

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
      const qs = questions.map((q, i) => ({ id: i + 1, text: q.text, imageUrl: q.imageUrl || '', points: Number(q.points) || 1, options: q.options.map((o) => ({ text: o.text, isCorrect: o.isCorrect, imageUrl: o.imageUrl || '' })) }));
      const { data } = await api.post('/api/tests/manual', buildPayload(qs));
      router.push(`/tests/${data.id}`);
    } catch (err) { setError(err.message); }
    setLoading(false);
  };

  const submitParsed = async (e) => {
    e.preventDefault();
    const metaErr = validateMeta();
    if (metaErr) { setError(metaErr); return; }
    if (docxQuestions.length === 0) { setError("Kamida 1 ta savol bo'lishi kerak"); return; }
    for (let i = 0; i < docxQuestions.length; i++) {
      if (!docxQuestions[i].text.trim()) { setError(`${i + 1}-savol matni bo'sh`); return; }
      if (!docxQuestions[i].options.some((o) => o.isCorrect)) { setError(`${i + 1}-savol uchun to'g'ri javob belgilanmagan`); return; }
    }
    setLoading(true); setError('');
    try {
      const qs = docxQuestions.map((q, i) => ({
        id: i + 1,
        text: q.text,
        imageUrl: q.imageUrl || '',
        points: Number(q.points) || 1,
        options: q.options.map((o) => ({ text: o.text, isCorrect: o.isCorrect, imageUrl: o.imageUrl || '' })),
      }));
      const { data } = await api.post('/api/tests/manual', buildPayload(qs));
      router.push(`/tests/${data.id}`);
    } catch (err) { setError(err.message); }
    setLoading(false);
  };

  const submitText = async (e) => {
    e.preventDefault();
    // If text was previewed → use edited cards
    if (docxQuestions.length > 0) { return submitParsed(e); }
    const metaErr = validateMeta();
    if (metaErr) { setError(metaErr); return; }
    if (!rawText.trim()) { setError('Matn kiritilmagan'); return; }
    setLoading(true); setError('');
    try {
      const { data } = await api.post('/api/tests/parse-text', { ...buildPayload([]), text: rawText });
      router.push(`/tests/${data.id}`);
    } catch (err) { setError(err.message); }
    setLoading(false);
  };

  const TABS = [
    { id: 'manual', label: "Qo'lda", Icon: PenLine },
    { id: 'docx', label: 'Word / PDF', Icon: FolderOpen },
    { id: 'text', label: 'Matn', Icon: ClipboardList },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/tests"
          className="flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] shadow-[var(--shadow-xs)] transition-colors"
        >
          <ChevronLeft size={16} />
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Yangi test</h1>
      </div>

      <input ref={imgInputRef} type="file" accept="image/*" className="hidden" onChange={handleImgUpload} />

      <MetaForm
        meta={meta} setMeta={setMeta}
        access={access} setAccess={setAccess}
        showAnswersToStudent={showAnswersToStudent} setShowAnswersToStudent={setShowAnswersToStudent}
        randomizeQ={randomizeQ} setRandomizeQ={setRandomizeQ}
        randomizeO={randomizeO} setRandomizeO={setRandomizeO}
        questionsPerAttempt={questionsPerAttempt} setQuestionsPerAttempt={setQuestionsPerAttempt}
        groups={groups}
      />

      <div className="flex gap-1 p-1 bg-[var(--color-bg-muted)] rounded-xl mb-6">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => { setTab(t.id); setError(''); }}
            className={cn(
              'flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors inline-flex items-center justify-center gap-1.5',
              tab === t.id
                ? 'bg-[var(--color-bg)] shadow text-[var(--color-accent)]'
                : 'text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]'
            )}
          >
            <t.Icon size={13} /> {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-[var(--color-danger-bg)] border border-[var(--color-danger)] text-[var(--color-danger)] rounded-lg px-4 py-3 text-sm mb-5">
          {error}
        </div>
      )}

      {tab === 'manual' && (
        <form onSubmit={submitManual}>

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
                      onChange={(e) => updateQuestion(q._key, 'points', Number(e.target.value))}
                      className="w-16 text-center text-sm"
                      title="Ball"
                    />
                    <span className="text-xs text-[var(--color-fg-muted)]">ball</span>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(q._key)}
                        className="text-[var(--color-danger)] hover:opacity-70 p-1 transition-opacity"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <Textarea
                  className="resize-none h-20 mb-2"
                  placeholder="Savol matni... (rasm uchun Ctrl+V yoki Cmd+V)"
                  value={q.text}
                  onChange={(e) => updateQuestion(q._key, 'text', e.target.value)}
                  onPaste={(e) => handlePasteImage(e, updateQuestion, q._key)}
                  required
                />
                <div className="mb-3">
                  {q.imageUrl ? (
                    <div className="relative inline-block">
                      <img src={q.imageUrl.replace(/^http:\/\//i, 'https://')} alt="" className="rounded-lg max-h-40 object-contain border border-[var(--color-border)]" />
                      <button type="button" onClick={() => updateQuestion(q._key, 'imageUrl', '')}
                        className="absolute -top-2 -right-2 bg-[var(--color-danger)] text-white rounded-full w-5 h-5 flex items-center justify-center hover:opacity-80 transition-opacity">
                        <X size={10} />
                      </button>
                    </div>
                  ) : (
                    <button type="button"
                      onClick={() => { imgUploadCtx.current = { fn: updateQuestion, key: q._key }; imgInputRef.current.click(); }}
                      disabled={imgUploading}
                      className="text-xs text-[var(--color-fg-muted)] border border-dashed border-[var(--color-border)] px-3 py-1.5 rounded-lg hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] flex items-center gap-1.5 transition-colors disabled:opacity-50">
                      <ImagePlus size={12} /> {imgUploading && imgUploadCtx.current?.key === q._key ? 'Yuklanmoqda...' : 'Rasm qo\'shish'}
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
                        onChange={() => updateOption(q._key, oi, 'isCorrect', true)}
                        className="accent-zinc-900 w-4 h-4 shrink-0"
                      />
                      <Input
                        className={cn('flex-1 text-sm', opt.isCorrect && 'border-[var(--color-accent)] bg-zinc-100')}
                        placeholder={`${String.fromCharCode(65 + oi)} variant`}
                        value={opt.text}
                        onChange={(e) => updateOption(q._key, oi, 'text', e.target.value)}
                      />
                      {q.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeOption(q._key, oi)}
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
                      onClick={() => addOption(q._key)}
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
            <Button type="button" variant="secondary" onClick={addQuestion}>
              <Plus size={14} /> Savol qo'shish
              <span className="text-[var(--color-fg-muted)]">({questions.length} ta)</span>
            </Button>
          </div>
          <Button type="submit" size="lg" className="w-full" loading={loading}>
            Testni saqlash
          </Button>
        </form>
      )}

      {tab === 'docx' && (
        <form onSubmit={submitParsed}>
          <Card className="mb-5">
            <h2 className="font-semibold mb-3">Word yoki PDF fayl yuklash</h2>
            <div
              className="border-2 border-dashed border-[var(--color-border)] rounded-xl p-8 text-center cursor-pointer hover:border-[var(--color-accent)] transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              <input ref={fileRef} type="file" accept=".docx,.docm,.pdf" className="hidden" onChange={handleDocxChange} />
              {docxFile ? (
                <div className="flex flex-col items-center">
                  <FileText size={36} className="text-[var(--color-accent)] mb-2" />
                  <div className="font-medium text-[var(--color-fg)]">{docxFile.name}</div>
                  <div className="text-xs text-[var(--color-fg-muted)] mt-1">{(docxFile.size / 1024).toFixed(1)} KB</div>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <FolderOpen size={36} className="text-[var(--color-fg-subtle)] mb-3" />
                  <div className="text-[var(--color-fg-muted)]">Word yoki PDF faylni bu yerga tashlang yoki bosing</div>
                  <div className="text-xs text-[var(--color-fg-subtle)] mt-1">.docx, .docm, .pdf — max 25 MB</div>
                </div>
              )}
            </div>
            {previewLoading && (
              <div className="mt-5 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950/40 dark:to-violet-950/40 p-6">
                {/* Spinning brain icon */}
                <div className="flex justify-center mb-4">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center">
                      <BrainCircuit size={30} className="text-indigo-600 dark:text-indigo-400" style={{ animation: 'pulse 1.5s ease-in-out infinite' }} />
                    </div>
                    <span className="absolute -top-1 -right-1 flex h-4 w-4">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-4 w-4 bg-indigo-500" />
                    </span>
                  </div>
                </div>

                {/* Title */}
                <div className="text-center mb-5">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <Sparkles size={15} className="text-violet-500" />
                    <span className="font-semibold text-[var(--color-fg)]">AI tahlil qilmoqda</span>
                    <Sparkles size={15} className="text-violet-500" />
                  </div>
                  <p className="text-xs text-[var(--color-fg-muted)]">Fayl o'qilmoqda va savollar ajratilmoqda…</p>
                </div>

                {/* Steps */}
                <div className="flex flex-col gap-2">
                  {[
                    { icon: FileText, label: 'PDF / Word fayl o\'qilmoqda', delay: '0ms' },
                    { icon: ScanText,  label: 'Matn va savollar aniqlanmoqda', delay: '300ms' },
                    { icon: ListChecks, label: 'Javob variantlari tekshirilmoqda', delay: '600ms' },
                  ].map(({ icon: Icon, label, delay }) => (
                    <div
                      key={label}
                      className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/60 dark:bg-white/5 border border-indigo-100 dark:border-indigo-800/50"
                      style={{ animation: `fadeSlideIn 0.4s ease both`, animationDelay: delay }}
                    >
                      <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center shrink-0">
                        <Icon size={12} className="text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <span className="text-sm text-[var(--color-fg-muted)] flex-1">{label}</span>
                      <span className="flex gap-0.5">
                        {[0,1,2].map(i => (
                          <span key={i} className="w-1 h-1 rounded-full bg-indigo-400" style={{ animation: `bounce 1.2s ease-in-out ${i*200}ms infinite` }} />
                        ))}
                      </span>
                    </div>
                  ))}
                </div>

                <style>{`
                  @keyframes fadeSlideIn {
                    from { opacity: 0; transform: translateY(6px); }
                    to   { opacity: 1; transform: translateY(0); }
                  }
                  @keyframes bounce {
                    0%,80%,100% { transform: translateY(0); opacity:0.4; }
                    40%         { transform: translateY(-4px); opacity:1; }
                  }
                `}</style>
              </div>
            )}
            <ParsePreviewResult data={preview} />
          </Card>

          {docxQuestions.length > 0 && (
            <>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-[var(--color-fg)]">
                  Savollar <span className="text-[var(--color-fg-muted)] font-normal">({docxQuestions.length} ta)</span>
                </h2>
                <span className="text-xs text-[var(--color-fg-muted)]">Tahrirlash mumkin</span>
              </div>
              <div className="flex flex-col gap-4 mb-5">
                {docxQuestions.map((q, qi) => (
                  <Card key={q._key} className={cn(!q.options.some(o => o.isCorrect) && 'border-amber-300 dark:border-amber-700')}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--color-fg)]">{qi + 1}-savol</span>
                        {!q.options.some(o => o.isCorrect) && (
                          <span className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 px-1.5 py-0.5 rounded-md">kalit yo'q</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Input type="number" min={1} max={10} value={q.points} onChange={(e) => updateDQ(q._key, 'points', Number(e.target.value))} className="w-16 text-center text-sm" title="Ball" />
                        <span className="text-xs text-[var(--color-fg-muted)]">ball</span>
                        {docxQuestions.length > 1 && (
                          <button type="button" onClick={() => removeDQ(q._key)} className="text-[var(--color-danger)] hover:opacity-70 p-1 transition-opacity">
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    <Textarea className="resize-none h-20 mb-2" placeholder="Savol matni... (rasm uchun Ctrl+V)" value={q.text} onChange={(e) => updateDQ(q._key, 'text', e.target.value)} onPaste={(e) => handlePasteImage(e, updateDQ, q._key)} required />
                    <div className="mb-3">
                      {q.imageUrl ? (
                        <div className="relative inline-block">
                          <img src={q.imageUrl.replace(/^http:\/\//i, 'https://')} alt="" className="rounded-lg max-h-40 object-contain border border-[var(--color-border)]" />
                          <button type="button" onClick={() => updateDQ(q._key, 'imageUrl', '')}
                            className="absolute -top-2 -right-2 bg-[var(--color-danger)] text-white rounded-full w-5 h-5 flex items-center justify-center hover:opacity-80 transition-opacity">
                            <X size={10} />
                          </button>
                        </div>
                      ) : (
                        <button type="button"
                          onClick={() => { imgUploadCtx.current = { fn: updateDQ, key: q._key }; imgInputRef.current.click(); }}
                          disabled={imgUploading}
                          className="text-xs text-[var(--color-fg-muted)] border border-dashed border-[var(--color-border)] px-3 py-1.5 rounded-lg hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] flex items-center gap-1.5 transition-colors disabled:opacity-50">
                          <ImagePlus size={12} /> Rasm qo'shish
                        </button>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      {q.options.map((opt, oi) => (
                        <div key={oi} className="flex items-center gap-2">
                          <input type="radio" name={`dcorrect-${q._key}`} checked={opt.isCorrect} onChange={() => updateDO(q._key, oi, 'isCorrect', true)} className="accent-zinc-900 w-4 h-4 shrink-0" />
                          <div className="flex-1">
                            <Input
                              className={cn('w-full text-sm', opt.isCorrect && 'border-[var(--color-accent)] bg-zinc-100')}
                              placeholder={`${String.fromCharCode(65 + oi)} variant`}
                              value={opt.text}
                              onChange={(e) => updateDO(q._key, oi, 'text', e.target.value)}
                            />
                            {opt.imageUrl && (
                              <img src={opt.imageUrl?.replace(/^http:\/\//i, 'https://')} alt="" className="mt-1 rounded max-h-24 object-contain" />
                            )}
                          </div>
                          {q.options.length > 2 && (
                            <button type="button" onClick={() => removeDO(q._key, oi)} className="text-[var(--color-fg-subtle)] hover:text-[var(--color-danger)] p-1 shrink-0 transition-colors">
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                      {q.options.length < 6 && (
                        <button type="button" onClick={() => addDO(q._key)} className="text-xs text-[var(--color-accent)] hover:opacity-70 mt-1 text-left transition-opacity">
                          + Variant qo'shish
                        </button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}

          {docxQuestions.length > 0 && <KeySection docxQuestions={docxQuestions} keyInput={keyInput} setKeyInput={setKeyInput} keyMsg={keyMsg} setKeyMsg={setKeyMsg} applyKeys={applyKeys} />}

          <Button type="submit" size="lg" className="w-full" loading={loading} disabled={!docxFile || docxQuestions.length === 0}>
            {docxQuestions.length > 0 ? `${docxQuestions.length} ta savol bilan testni saqlash` : 'Testni saqlash'}
          </Button>
        </form>
      )}

      {tab === 'text' && (
        <form onSubmit={submitText}>
          <Card className="mb-5">
            <h2 className="font-semibold mb-3">Matn kiritish</h2>
            <p className="text-xs text-[var(--color-fg-muted)] mb-3">
              Format: <code className="bg-[var(--color-bg-muted)] px-1 rounded">1. Savol matni{'\n'}A) Javob 1*{'\n'}B) Javob 2</code> (* = to'g'ri javob)
            </p>
            <Textarea
              className="resize-none h-48 font-mono text-sm"
              placeholder={'1. 2+2=?\nA) 3\nB) 4*\nC) 5\nD) 6'}
              value={rawText}
              onChange={(e) => { setRawText(e.target.value); setDocxQuestions([]); setTextPreview(null); }}
            />
            <div className="flex gap-3 mt-3">
              <Button type="button" variant="secondary" size="sm" onClick={handleTextPreview} loading={previewLoading}>
                <Eye size={13} /> Tahlil qilish
              </Button>
            </div>
          </Card>

          {docxQuestions.length > 0 && (
            <>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-[var(--color-fg)]">
                  Savollar <span className="text-[var(--color-fg-muted)] font-normal">({docxQuestions.length} ta)</span>
                </h2>
                <span className="text-xs text-[var(--color-fg-muted)]">Tahrirlash mumkin</span>
              </div>
              <div className="flex flex-col gap-4 mb-5">
                {docxQuestions.map((q, qi) => (
                  <Card key={q._key}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-semibold text-[var(--color-fg)]">{qi + 1}-savol</span>
                      <div className="flex items-center gap-2">
                        <Input type="number" min={1} max={10} value={q.points} onChange={(e) => updateDQ(q._key, 'points', Number(e.target.value))} className="w-16 text-center text-sm" title="Ball" />
                        <span className="text-xs text-[var(--color-fg-muted)]">ball</span>
                        {docxQuestions.length > 1 && (
                          <button type="button" onClick={() => removeDQ(q._key)} className="text-[var(--color-danger)] hover:opacity-70 p-1 transition-opacity">
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    <Textarea className="resize-none h-20 mb-2" placeholder="Savol matni... (rasm uchun Ctrl+V)" value={q.text} onChange={(e) => updateDQ(q._key, 'text', e.target.value)} onPaste={(e) => handlePasteImage(e, updateDQ, q._key)} required />
                    <div className="mb-3">
                      {q.imageUrl ? (
                        <div className="relative inline-block">
                          <img src={q.imageUrl.replace(/^http:\/\//i, 'https://')} alt="" className="rounded-lg max-h-40 object-contain border border-[var(--color-border)]" />
                          <button type="button" onClick={() => updateDQ(q._key, 'imageUrl', '')}
                            className="absolute -top-2 -right-2 bg-[var(--color-danger)] text-white rounded-full w-5 h-5 flex items-center justify-center hover:opacity-80 transition-opacity">
                            <X size={10} />
                          </button>
                        </div>
                      ) : (
                        <button type="button"
                          onClick={() => { imgUploadCtx.current = { fn: updateDQ, key: q._key }; imgInputRef.current.click(); }}
                          disabled={imgUploading}
                          className="text-xs text-[var(--color-fg-muted)] border border-dashed border-[var(--color-border)] px-3 py-1.5 rounded-lg hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] flex items-center gap-1.5 transition-colors disabled:opacity-50">
                          <ImagePlus size={12} /> Rasm qo'shish
                        </button>
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      {q.options.map((opt, oi) => (
                        <div key={oi} className="flex items-center gap-2">
                          <input type="radio" name={`tcorrect-${q._key}`} checked={opt.isCorrect} onChange={() => updateDO(q._key, oi, 'isCorrect', true)} className="accent-zinc-900 w-4 h-4 shrink-0" />
                          <Input
                            className={cn('flex-1 text-sm', opt.isCorrect && 'border-[var(--color-accent)] bg-zinc-100')}
                            placeholder={`${String.fromCharCode(65 + oi)} variant`}
                            value={opt.text}
                            onChange={(e) => updateDO(q._key, oi, 'text', e.target.value)}
                          />
                          {q.options.length > 2 && (
                            <button type="button" onClick={() => removeDO(q._key, oi)} className="text-[var(--color-fg-subtle)] hover:text-[var(--color-danger)] p-1 shrink-0 transition-colors">
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                      {q.options.length < 6 && (
                        <button type="button" onClick={() => addDO(q._key)} className="text-xs text-[var(--color-accent)] hover:opacity-70 mt-1 text-left transition-opacity">
                          + Variant qo'shish
                        </button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}

          {docxQuestions.length > 0 && <KeySection docxQuestions={docxQuestions} keyInput={keyInput} setKeyInput={setKeyInput} keyMsg={keyMsg} setKeyMsg={setKeyMsg} applyKeys={applyKeys} />}

          <Button type="submit" size="lg" className="w-full" loading={loading} disabled={!rawText.trim() && docxQuestions.length === 0}>
            {docxQuestions.length > 0 ? `${docxQuestions.length} ta savol bilan testni saqlash` : 'Testni saqlash'}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function CreateTestPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64 text-[var(--color-fg-muted)]">Yuklanmoqda...</div>}>
      <CreateTestContent />
    </Suspense>
  );
}
