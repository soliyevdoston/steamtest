'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { RefreshCw, Check, X } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { cn } from '@/lib/utils';

const STATUS_LABELS = { pending: 'Kutilmoqda', approved: 'Ruxsat berildi', rejected: 'Rad etildi' };
const STATUS_VARIANTS = { pending: 'warning', approved: 'success', rejected: 'danger' };

export default function RetakePage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [actionIds, setActionIds] = useState(new Set());

  const load = async () => {
    setLoading(true);
    try { const { data } = await api.get(`/api/retake?status=${filter}`); setRequests(data); }
    catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [filter]);

  const handle = async (id, action) => {
    setActionIds((s) => new Set(s).add(id));
    try { await api.post(`/api/retake/${id}/${action}`); await load(); }
    catch (err) { alert(err.message); }
    setActionIds((s) => { const n = new Set(s); n.delete(id); return n; });
  };

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Qayta yechish so'rovlari"
        description="O'quvchilarning qayta yechish so'rovlarini ko'rib chiqing"
      />

      {/* Filter tabs */}
      <div className="flex gap-1 p-1 bg-[var(--color-bg-muted)] rounded-xl mb-6 max-w-xs">
        {['pending', 'approved', 'rejected'].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={cn(
              'flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors',
              filter === s
                ? 'bg-[var(--color-bg)] shadow-[var(--shadow-xs)] text-[var(--color-accent)]'
                : 'text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]'
            )}
          >
            {STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] h-20 animate-pulse" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <Card>
          <EmptyState
            icon={RefreshCw}
            title={filter === 'pending' ? "Kutilayotgan so'rovlar yo'q" : "Bu holatda so'rovlar yo'q"}
            size="lg"
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-2">
          {requests.map((req) => {
            const busy = actionIds.has(req.id);
            const name = req.student?.fullName || 'Noma\'lum';
            return (
              <div
                key={req.id}
                className={cn(
                  'flex items-center gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 shadow-[var(--shadow-xs)] transition-opacity',
                  busy && 'opacity-60'
                )}
              >
                <Avatar name={name} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <span className="font-medium text-[var(--color-fg)]">{name}</span>
                    {req.student?.username && (
                      <code className="text-xs text-[var(--color-fg-muted)] bg-[var(--color-bg-muted)] px-1.5 py-0.5 rounded">
                        @{req.student.username}
                      </code>
                    )}
                    <Badge variant={STATUS_VARIANTS[req.status]} dot>{STATUS_LABELS[req.status]}</Badge>
                  </div>
                  <div className="text-[13px] text-[var(--color-fg-muted)]">
                    Test: <span className="text-[var(--color-fg)] font-medium">{req.test?.title || '—'}</span>
                  </div>
                  {req.comment && (
                    <div className="mt-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-200">
                      💬 {req.comment}
                    </div>
                  )}
                  <div className="text-xs text-[var(--color-fg-subtle)] mt-0.5">
                    {req.createdAt ? new Date(req.createdAt).toLocaleString('uz-UZ') : ''}
                  </div>
                </div>

                {req.status === 'pending' && (
                  <div className="flex gap-2 shrink-0">
                    <Button variant="success" size="sm" onClick={() => handle(req.id, 'approve')} disabled={busy}>
                      <Check size={13} /> Ruxsat
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => handle(req.id, 'reject')} disabled={busy}>
                      <X size={13} /> Rad
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
