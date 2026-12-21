'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';

const STATUS_LABELS = { pending: 'Kutilmoqda', approved: 'Ruxsat berildi', rejected: 'Rad etildi' };
const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  approved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  rejected: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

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
    <div>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Qayta yechish so'rovlari</h1>

      {/* Filter tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-6 max-w-xs">
        {['pending', 'approved', 'rejected'].map((s) => (
          <button key={s} onClick={() => setFilter(s)}
            className={`flex-1 py-2 rounded-lg text-xs font-medium transition-colors ${filter === s ? 'bg-white dark:bg-slate-700 shadow text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
            {STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="card p-5 h-20 animate-pulse bg-slate-100 dark:bg-slate-800" />)}</div>
      ) : requests.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="text-5xl mb-4">🔄</div>
          <div className="text-slate-500">{filter === 'pending' ? "Kutilayotgan so'rovlar yo'q" : "Bu holatda so'rovlar yo'q"}</div>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => {
            const busy = actionIds.has(req.id);
            return (
              <div key={req.id} className={`card p-5 flex items-start gap-4 transition-opacity ${busy ? 'opacity-60' : ''}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {req.student?.fullName || "Noma'lum"}
                    </span>
                    {req.student?.username && <span className="text-xs text-slate-400 font-mono">@{req.student.username}</span>}
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[req.status]}`}>{STATUS_LABELS[req.status]}</span>
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">
                    Test: <span className="font-medium text-slate-800 dark:text-slate-200">{req.test?.title || '—'}</span>
                  </div>
                  {req.message && (
                    <div className="mt-1.5 text-sm text-slate-500 italic">"{req.message}"</div>
                  )}
                  <div className="text-xs text-slate-400 mt-1">{req.createdAt ? new Date(req.createdAt).toLocaleString('uz-UZ') : ''}</div>
                </div>

                {req.status === 'pending' && (
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => handle(req.id, 'approve')}
                      disabled={busy}
                      className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                    >
                      ✓ Ruxsat
                    </button>
                    <button
                      onClick={() => handle(req.id, 'reject')}
                      disabled={busy}
                      className="bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/20 dark:text-red-400 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                    >
                      ✗ Rad
                    </button>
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
