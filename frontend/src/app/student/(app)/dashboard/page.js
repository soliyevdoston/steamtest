'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';

export default function StudentDashboard() {
  const router = useRouter();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try { const { data } = await api.get('/api/student/tests'); setTests(data); }
    catch {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // Real-time: when admin starts/stops test, refresh
  useEffect(() => {
    const socket = getSocket();
    const handler = () => load();
    socket.on('testStarted', handler);
    socket.on('testStopped', handler);
    return () => { socket.off('testStarted', handler); socket.off('testStopped', handler); };
  }, []);

  const startTest = (testId) => router.push(`/student/test/${testId}`);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Mavjud testlar</h1>
      <p className="text-slate-500 text-sm mb-6">Admin tomonidan faollashtirilgan testlar ko'rsatiladi</p>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[...Array(2)].map((_, i) => <div key={i} className="card p-5 h-28 animate-pulse bg-slate-100 dark:bg-slate-800" />)}
        </div>
      ) : tests.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="text-5xl mb-4">⏳</div>
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-1">Hozircha faol test yo'q</h3>
          <p className="text-slate-400 text-sm">Admin test boshlagandan so'ng bu yerda paydo bo'ladi</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {tests.map((test) => (
            <div key={test.id} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{test.title}</h3>
                  <div className="text-sm text-slate-500 mt-0.5 flex items-center gap-3">
                    <span>⏱ {test.duration} daqiqa</span>
                    <span>❓ {test.questionCount || '—'} savol</span>
                  </div>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse mt-1" />
              </div>
              <button onClick={() => startTest(test.id)} className="btn-primary w-full text-sm mt-2">
                Testni boshlash →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
