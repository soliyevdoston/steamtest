'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/api';
import Link from 'next/link';

export default function GroupDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newStudent, setNewStudent] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [error, setError] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [groupName, setGroupName] = useState('');

  const load = async () => {
    try { const { data } = await api.get(`/api/groups/${id}`); setGroup(data); setGroupName(data.name); } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, [id]);

  const addStudent = async (e) => {
    e.preventDefault();
    if (!newStudent.trim()) return;
    setAdding(true); setError('');
    try { await api.post(`/api/groups/${id}/students`, { fullName: newStudent.trim() }); setNewStudent(''); load(); }
    catch (err) { setError(err.message); }
    setAdding(false);
  };

  const addBulk = async (e) => {
    e.preventDefault();
    const names = bulkText.split('\n').map((n) => n.trim()).filter(Boolean);
    if (!names.length) return;
    setAdding(true); setError('');
    try { await api.post(`/api/groups/${id}/students/bulk`, { fullNames: names }); setBulkText(''); setShowBulk(false); load(); }
    catch (err) { setError(err.message); }
    setAdding(false);
  };

  const deleteStudent = async (studentId) => {
    if (!confirm('O\'quvchini o\'chirish?')) return;
    try { await api.delete(`/api/groups/students/${studentId}`); load(); }
    catch (err) { alert(err.message); }
  };

  const saveGroupName = async () => {
    if (!groupName.trim()) return;
    try { await api.put(`/api/groups/${id}`, { name: groupName.trim() }); setEditingName(false); load(); }
    catch (err) { alert(err.message); }
  };

  const BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5001';

  if (loading) return <div className="flex items-center justify-center h-64 text-slate-400">Yuklanmoqda...</div>;
  if (!group) return <div className="text-center py-16 text-red-500">Guruh topilmadi</div>;

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/groups" className="text-slate-400 hover:text-slate-600">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </Link>
        {editingName ? (
          <div className="flex items-center gap-2">
            <input className="input text-xl font-bold w-48" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
            <button onClick={saveGroupName} className="btn-primary text-sm py-1.5">Saqlash</button>
            <button onClick={() => setEditingName(false)} className="btn-secondary text-sm py-1.5">Bekor</button>
          </div>
        ) : (
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            {group.name}
            <button onClick={() => setEditingName(true)} className="text-slate-400 hover:text-slate-600 ml-1">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
            </button>
          </h1>
        )}
        <span className="text-sm text-slate-500 ml-2">{group.students?.length || 0} ta o'quvchi</span>
      </div>

      <div className="flex gap-3 mb-6 flex-wrap">
        <button onClick={() => setShowBulk(!showBulk)} className="btn-secondary text-sm">
          📋 Ko'p qo'shish
        </button>
        <a href={`${BASE}/api/groups/${id}/credentials.csv`} className="btn-secondary text-sm flex items-center gap-1.5">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
          Login/Parollarni yuklab olish (CSV)
        </a>
      </div>

      {/* Bitta qo'shish */}
      <div className="card p-5 mb-5">
        <h2 className="font-semibold text-slate-900 dark:text-white mb-3">O'quvchi qo'shish</h2>
        <form onSubmit={addStudent} className="flex gap-3">
          <input className="input flex-1" placeholder="Ism Familya" value={newStudent} onChange={(e) => setNewStudent(e.target.value)} required />
          <button type="submit" className="btn-primary" disabled={adding}>{adding ? '...' : 'Qo\'shish'}</button>
        </form>
        {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
      </div>

      {/* Ko'p qo'shish */}
      {showBulk && (
        <div className="card p-5 mb-5">
          <h2 className="font-semibold text-slate-900 dark:text-white mb-3">Ko'p o'quvchi qo'shish <span className="text-slate-400 font-normal text-sm">(har qatorda bir ism)</span></h2>
          <form onSubmit={addBulk}>
            <textarea className="input h-36 resize-none font-mono text-sm" placeholder={"Alisher Nazarov\nMalika Rahimova\nSardor Toshmatov"} value={bulkText} onChange={(e) => setBulkText(e.target.value)} required />
            <div className="flex gap-3 mt-3">
              <button type="submit" className="btn-primary" disabled={adding}>{adding ? 'Qo\'shilmoqda...' : `Qo'shish (${bulkText.split('\n').filter((l) => l.trim()).length} ta)`}</button>
              <button type="button" className="btn-secondary" onClick={() => setShowBulk(false)}>Bekor</button>
            </div>
          </form>
        </div>
      )}

      {/* O'quvchilar jadvali */}
      <div className="card overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-700">
          <h2 className="font-semibold text-slate-900 dark:text-white">O'quvchilar ro'yxati</h2>
        </div>
        {!group.students?.length ? (
          <div className="p-12 text-center text-slate-400">Hali o'quvchi yo'q</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800">
                <tr>
                  <th className="text-left px-4 py-3 text-slate-500 font-medium">#</th>
                  <th className="text-left px-4 py-3 text-slate-500 font-medium">Ism-Familya</th>
                  <th className="text-left px-4 py-3 text-slate-500 font-medium">Login</th>
                  <th className="text-left px-4 py-3 text-slate-500 font-medium">Parol</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {group.students.map((s, i) => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-3 text-slate-400">{i + 1}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{s.fullName}</td>
                    <td className="px-4 py-3 font-mono text-indigo-600 dark:text-indigo-400">{s.username}</td>
                    <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">{s.plainPass}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => deleteStudent(s.id)} className="text-red-400 hover:text-red-600 p-1">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
