'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import api from '@/lib/api';
import Link from 'next/link';
import { Plus, Play, Square, BarChart2, PieChart, Pencil, Copy, Trash2, Timer, FileUp, FileCheck } from 'lucide-react';
import { getSocket } from '@/lib/socket';
import { Card } from '@/components/ui/Card';
import { Button, IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';

function Tip({ label, children }) {
  return (
    <div className="relative group/tip">
      {children}
      <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 rounded bg-gray-900 px-2 py-0.5 text-[11px] text-white whitespace-nowrap opacity-0 group-hover/tip:opacity-100 transition-opacity z-30">
        {label}
      </span>
    </div>
  );
}

export default function TestsPage() {
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionIds, setActionIds] = useState(new Set());
  const [search, setSearch] = useState('');
  const [uploadingId, setUploadingId] = useState(null);
  const solutionInputRef = useRef();
  const solutionTargetId = useRef(null);

  const load = useCallback(async () => {
    try { const { data } = await api.get('/api/tests'); setTests(data); } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const socket = getSocket();
    const handler = () => load();
    socket.on('testStarted', handler);
    socket.on('testStopped', handler);
    return () => { socket.off('testStarted', handler); socket.off('testStopped', handler); };
  }, [load]);

  const withAction = async (id, fn) => {
    setActionIds((s) => new Set(s).add(id));
    try { await fn(); await load(); } catch (err) { alert(err.message); }
    setActionIds((s) => { const n = new Set(s); n.delete(id); return n; });
  };

  const toggleTest = (test) =>
    withAction(test.id, () =>
      test.isStarted ? api.post(`/api/tests/${test.id}/stop`) : api.post(`/api/tests/${test.id}/start`)
    );
  const duplicateTest = (id) => withAction(id, () => api.post(`/api/tests/${id}/duplicate`));

  const handleSolutionClick = (testId) => {
    solutionTargetId.current = testId;
    solutionInputRef.current?.click();
  };

  const handleSolutionFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const testId = solutionTargetId.current;
    if (!file || !testId) return;
    setUploadingId(testId);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api.post(`/api/tests/${testId}/upload-solution`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      await load();
    } catch (err) { alert('Yuklanmadi: ' + (err.response?.data?.message || err.message)); }
    setUploadingId(null);
    solutionTargetId.current = null;
  };

  const deleteTest = async (id, title) => {
    if (!confirm(`"${title}" testini o'chirishga ishonchingiz komilmi?`)) return;
    withAction(id, () => api.delete(`/api/tests/${id}`));
  };

  const filtered = tests.filter((t) =>
    !search.trim() || t.title.toLowerCase().includes(search.toLowerCase()) || t.testLogin?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-6xl">
      <PageHeader
        title="Testlar"
        description="O'quvchilar uchun testlarni boshqaring"
        action={
          <Link href="/tests/create">
            <Button size="sm"><Plus size={14} /> Yangi test</Button>
          </Link>
        }
      />

      <div className="mb-5 max-w-sm">
        <Input
          placeholder="Qidirish (sarlavha, login)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <input ref={solutionInputRef} type="file" accept=".pdf,.docx,.docm,.doc" className="hidden" onChange={handleSolutionFile} />

      {loading ? (
        <div className="flex flex-col gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 h-16 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Plus}
            title={search ? 'Topilmadi' : 'Hali test yo\'q'}
            description={search ? 'Boshqa so\'z bilan qidiring' : 'Birinchi testingizni yarating'}
            action={!search && (
              <Link href="/tests/create">
                <Button size="sm"><Plus size={14} /> Yangi test yaratish</Button>
              </Link>
            )}
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((test) => {
            const busy = actionIds.has(test.id);
            return (
              <div
                key={test.id}
                className={`flex items-center gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 shadow-[var(--shadow-xs)] transition-opacity ${busy ? 'opacity-60' : ''}`}
              >
                <div className={`h-2 w-2 rounded-full shrink-0 ${test.isStarted ? 'bg-emerald-500 animate-pulse' : 'bg-[var(--color-border)]'}`} />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-[var(--color-fg)] truncate">{test.title}</span>
                    {test.isStarted && <Badge variant="success" dot>Faol</Badge>}
                    {test.isPublic && <Badge variant="info">Umumiy</Badge>}
                  </div>
                  <div className="text-xs text-[var(--color-fg-muted)] mt-0.5 flex items-center gap-3">
                    <code className="bg-[var(--color-bg-muted)] px-1.5 py-0.5 rounded text-[11px]">{test.testLogin}</code>
                    <span className="inline-flex items-center gap-1"><Timer size={11} />{test.duration} daqiqa</span>
                    <span>{test.questionCount || '—'} savol</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <Tip label={test.isStarted ? "To'xtatish" : 'Boshlash'}>
                    <IconButton variant={test.isStarted ? 'danger' : 'success'} size="sm" onClick={() => toggleTest(test)} disabled={busy}>
                      {test.isStarted ? <Square size={13} /> : <Play size={13} />}
                    </IconButton>
                  </Tip>
                  <Tip label="Natijalar">
                    <Link href={`/results?testId=${test.id}`}>
                      <IconButton variant="ghost" size="sm"><BarChart2 size={13} /></IconButton>
                    </Link>
                  </Tip>
                  <Tip label="Statistika">
                    <Link href={`/tests/${test.id}/stats`}>
                      <IconButton variant="ghost" size="sm"><PieChart size={13} /></IconButton>
                    </Link>
                  </Tip>
                  <Tip label={test.solutionFileUrl ? 'Yechim yuklangan — yangilash' : 'Yechim yuklash'}>
                    <IconButton variant="ghost" size="sm" onClick={() => handleSolutionClick(test.id)} disabled={busy || uploadingId === test.id} className={test.solutionFileUrl ? 'text-emerald-600 hover:text-emerald-700' : ''}>
                      {uploadingId === test.id ? <span className="text-[10px]">...</span> : test.solutionFileUrl ? <FileCheck size={13} /> : <FileUp size={13} />}
                    </IconButton>
                  </Tip>
                  <Tip label="Tahrirlash">
                    <Link href={`/tests/${test.id}`}>
                      <IconButton variant="ghost" size="sm"><Pencil size={13} /></IconButton>
                    </Link>
                  </Tip>
                  <Tip label="Nusxa olish">
                    <IconButton variant="ghost" size="sm" onClick={() => duplicateTest(test.id)} disabled={busy}>
                      <Copy size={13} />
                    </IconButton>
                  </Tip>
                  <Tip label="O'chirish">
                    <IconButton variant="ghost" size="sm" onClick={() => deleteTest(test.id, test.title)} disabled={busy} className="hover:text-[var(--color-danger)]">
                      <Trash2 size={13} />
                    </IconButton>
                  </Tip>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
