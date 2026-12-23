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

export default function StudentTestsPage() {
  const router = useRouter();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);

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
            <Card key={test.id} className="flex flex-col hover:border-[var(--color-accent)] transition-colors">
              <div className="flex items-start gap-3 mb-4">
                <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center shrink-0 mt-0.5">
                  <FileText size={18} className="text-indigo-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    <Badge variant="success" size="xs">Faol</Badge>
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
                <Button className="w-full" onClick={() => router.push(`/test/${test.id}`)}>
                  Testni boshlash <ArrowRight size={15} />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
