'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';

export default function GroupsPage() {
  const router = useRouter();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try { const { data } = await api.get('/api/groups'); setGroups(data); } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const createGroup = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true); setError('');
    try {
      await api.post('/api/groups', { name: newName.trim() });
      setNewName(''); setShowForm(false); load();
    } catch (err) { setError(err.message); }
    setCreating(false);
  };

  const deleteGroup = async (id) => {
    if (!confirm('Guruhni va barcha o\'quvchilarini o\'chirishga ishonchingiz komilmi?')) return;
    try { await api.delete(`/api/groups/${id}`); load(); } catch (err) { alert(err.message); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Guruhlar</h1>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary text-sm">+ Guruh yaratish</button>
      </div>

      {showForm && (
        <div className="card p-5 mb-6">
          <h2 className="font-semibold text-slate-900 dark:text-white mb-4">Yangi guruh</h2>
          <form onSubmit={createGroup} className="flex gap-3">
            <input className="input flex-1" placeholder="Guruh nomi (masalan: 10-A)" value={newName} onChange={(e) => setNewName(e.target.value)} autoFocus required />
            <button type="submit" className="btn-primary" disabled={creating}>{creating ? 'Yaratilmoqda...' : 'Yaratish'}</button>
            <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Bekor</button>
          </form>
          {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="card p-5 h-28 animate-pulse bg-slate-100 dark:bg-slate-800" />)}
        </div>
      ) : groups.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">👥</div>
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">Guruhlar yo'q</h3>
          <p className="text-slate-500 text-sm mb-4">Birinchi guruhni yarating</p>
          <button onClick={() => setShowForm(true)} className="btn-primary text-sm">+ Guruh yaratish</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((group) => (
            <div key={group.id} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{group.name}</h3>
                  <p className="text-sm text-slate-500 mt-0.5">{group.studentCount || 0} ta o'quvchi</p>
                </div>
                <button onClick={() => deleteGroup(group.id)} className="text-red-400 hover:text-red-600 p-1" title="O'chirish">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
              <div className="flex gap-2 mt-4">
                <Link href={`/admin/groups/${group.id}`} className="btn-primary text-xs flex-1 text-center py-2">Batafsil</Link>
                <a href={`${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5001'}/api/groups/${group.id}/credentials.csv`} className="btn-secondary text-xs px-3 py-2 flex items-center gap-1" title="CSV yuklab olish">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  CSV
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
