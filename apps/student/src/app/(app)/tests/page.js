'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { Clock, FileQuestion, ArrowRight, FileText, RefreshCw, Send, X } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { cn } from '@/lib/utils';

function RetakeModal({ test, onClose, onSent }) {
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setLoading(true);
    setError('');
    try {
      await api.post('/api/student/retake', { testId: test.id, comment });
      onSent();
    } catch (err) {
      setError(err.response?.data?.message || 'Xatolik yuz berdi');
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] shadow-xl p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-semibold text-[var(--color-fg)]">Qayta yechish so'rovi</h3>
            <p className="text-xs text-[var(--color-fg-muted)] mt-0.5">{test.title}</p>
          </div>
          <button onClick={onClose} className="text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="mb-4">
          <label className="block text-xs font-medium text-[var(--color-fg-muted)] mb-1.5">
            Izoh (sabab) <span className="text-[var(--color-fg-subtle)]">— ixtiyoriy</span>
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Masalan: imtihon paytida internet uzildi, kasal edim..."
            rows={3}
            maxLength={300}
            className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-subtle)] text-sm text-[var(--color-fg)] placeholder:text-[var(--color-fg-subtle)] focus:outline-none focus:border-[var(--color-accent)] resize-none"
          />
          <div className="text-right text-xs text-[var(--color-fg-subtle)] mt-1">{comment.length}/300</div>
        </div>

        {error && (
          <div className="mb-3 px-3 py-2 rounded-lg bg-[var(--color-danger-bg)] text-[var(--color-danger)] text-sm">
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>Bekor</Button>
          <Button className="flex-1" onClick={submit} loading={loading}>
            <Send size={14} /> So'rov yuborish
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function StudentTestsPage() {
  const router = useRouter();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [retakeModal, setRetakeModal] = useState(null); // test object

  const load = async () => {
    try {
      const { data } = await api.get('/api/student/tests');
      setTests(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    const socket = getSocket();
    const handler = () => load();
    socket.on('testStarted', handler);
    socket.on('testStopped', handler);
    return () => { socket.off('testStarted', handler); socket.off('testStopped', handler); };
  }, []);

  const handleRetakeSent = () => {
    setRetakeModal(null);
    load();
  };

  const renderAction = (test) => {
    if (!test.hasResult) {
      return (
        <Button className="w-full" onClick={() => router.push(`/test/${test.id}`)}>
          Testni boshlash <ArrowRight size={15} />
        </Button>
      );
    }

    const s = test.retakeStatus;

    if (s === 'approved') {
      return (
        <Button className="w-full" variant="success" onClick={() => router.push(`/test/${test.id}`)}>
          Testni boshlash <ArrowRight size={15} />
        </Button>
      );
    }

    if (s === 'pending') {
      return (
        <div className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-amber-700 dark:text-amber-300 text-sm font-medium">
          <RefreshCw size={14} className="animate-spin" />
          So'rov ko'rib chiqilmoqda...
        </div>
      );
    }

    if (s === 'rejected') {
      return (
        <div className="flex flex-col gap-2">
          <div className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-danger-bg)] border border-[var(--color-danger)]/20 text-[var(--color-danger)] text-xs font-medium">
            So'rov rad etildi
          </div>
          <Button className="w-full" size="sm" variant="secondary" onClick={() => setRetakeModal(test)}>
            <RefreshCw size={13} /> Qayta so'rov yuborish
          </Button>
        </div>
      );
    }

    // hasResult but no retake request yet
    return (
      <Button className="w-full" variant="secondary" onClick={() => setRetakeModal(test)}>
        <RefreshCw size={14} /> Qayta yechish so'rovi
      </Button>
    );
  };

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Testlar"
        description="Admin tomonidan faollashtirilgan testlar"
        action={
          tests.length > 0 && (
            <Badge variant="success" size="md">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse inline-block mr-1" />
              {tests.length} ta faol
            </Badge>
          )
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] h-36 animate-pulse" />
          ))}
        </div>
      ) : tests.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileText}
            title="Hozircha faol test yo'q"
            description="Admin test boshlagandan so'ng bu yerda paydo bo'ladi. Real vaqtda yangilanadi."
            size="lg"
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {tests.map((test) => (
            <Card
              key={test.id}
              className={cn(
                'flex flex-col transition-colors',
                !test.hasResult && 'hover:border-[var(--color-accent)]'
              )}
            >
              <div className="flex items-start gap-3 mb-4">
                <div className={cn(
                  'h-10 w-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
                  test.hasResult ? 'bg-[var(--color-bg-muted)]' : 'bg-indigo-500/10'
                )}>
                  <FileText size={18} className={test.hasResult ? 'text-[var(--color-fg-muted)]' : 'text-indigo-500'} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    {test.hasResult ? (
                      <Badge variant={
                        test.retakeStatus === 'approved' ? 'success' :
                        test.retakeStatus === 'pending' ? 'warning' :
                        test.retakeStatus === 'rejected' ? 'danger' : 'secondary'
                      } size="xs">
                        {test.retakeStatus === 'approved' ? 'Qayta ruxsat' :
                         test.retakeStatus === 'pending' ? 'So\'rov kutilmoqda' :
                         test.retakeStatus === 'rejected' ? 'So\'rov rad etildi' : 'Yechilgan'}
                      </Badge>
                    ) : (
                      <>
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                        <Badge variant="success" size="xs">Faol</Badge>
                      </>
                    )}
                  </div>
                  <h3 className="font-semibold text-[var(--color-fg)] leading-snug">{test.title}</h3>
                </div>
              </div>

              <div className="flex items-center gap-4 text-sm text-[var(--color-fg-muted)] mb-4">
                <span className="flex items-center gap-1.5">
                  <Clock size={13} className="shrink-0" />
                  {test.duration} daqiqa
                </span>
                <span className="flex items-center gap-1.5">
                  <FileQuestion size={13} className="shrink-0" />
                  {test.questionCount || '—'} savol
                </span>
              </div>

              <div className="mt-auto">
                {renderAction(test)}
              </div>
            </Card>
          ))}
        </div>
      )}

      {retakeModal && (
        <RetakeModal
          test={retakeModal}
          onClose={() => setRetakeModal(null)}
          onSent={handleRetakeSent}
        />
      )}
    </div>
  );
}
