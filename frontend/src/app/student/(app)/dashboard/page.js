'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { Clock, FileQuestion, ArrowRight, FileText } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';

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

  useEffect(() => {
    const socket = getSocket();
    const handler = () => load();
    socket.on('testStarted', handler);
    socket.on('testStopped', handler);
    return () => { socket.off('testStarted', handler); socket.off('testStopped', handler); };
  }, []);

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Mavjud testlar"
        description="Admin tomonidan faollashtirilgan testlar ko'rsatiladi"
      />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] h-28 animate-pulse" />
          ))}
        </div>
      ) : tests.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileText}
            title="Hozircha faol test yo'q"
            description="Admin test boshlagandan so'ng bu yerda paydo bo'ladi"
            size="lg"
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {tests.map((test) => (
            <Card key={test.id} interactive className="flex flex-col">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    <Badge variant="success" size="xs">Faol</Badge>
                  </div>
                  <h3 className="font-semibold text-[var(--color-fg)] truncate">{test.title}</h3>
                  <div className="flex items-center gap-3 text-xs text-[var(--color-fg-muted)] mt-1">
                    <span className="flex items-center gap-1"><Clock size={11} /> {test.duration} daqiqa</span>
                    <span className="flex items-center gap-1"><FileQuestion size={11} /> {test.questionCount || '—'} savol</span>
                  </div>
                </div>
              </div>
              <div className="mt-auto pt-3">
                <Button
                  className="w-full"
                  onClick={() => router.push(`/student/test/${test.id}`)}
                >
                  Testni boshlash <ArrowRight size={14} />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
