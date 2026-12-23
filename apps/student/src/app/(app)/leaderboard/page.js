'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Trophy, Crown, Medal, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StudentLeaderboardPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/student/leaderboard')
      .then(({ data }) => setRows(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const myRank = rows.findIndex((r) => r.isMe);
  const top3 = rows.slice(0, 3);

  const podiumOrder = [1, 0, 2]; // 2nd, 1st, 3rd

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Reyting"
        description="Guruhdagi eng yaxshi natija ko'rsatgan o'quvchilar"
      />

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-[var(--color-bg-muted)] animate-pulse" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={Users}
            title="Hali natija yo'q"
            description="Guruhda test yechilgandan so'ng reyting ko'rsatiladi"
            size="lg"
          />
        </Card>
      ) : (
        <>
          {/* Top 3 podium */}
          {top3.length >= 1 && (
            <div className="grid grid-cols-3 gap-3 mb-5">
              {podiumOrder.map((idx) => {
                const r = rows[idx];
                if (!r) return <div key={idx} />;
                const place = idx + 1;
                const colors = {
                  1: { border: 'border-amber-400/50 dark:border-amber-600/50', icon: <Crown size={15} className="text-amber-500" />, score: 'text-amber-600 dark:text-amber-400' },
                  2: { border: 'border-zinc-300/60 dark:border-zinc-600/60', icon: <Medal size={15} className="text-zinc-400" />, score: 'text-zinc-500 dark:text-zinc-400' },
                  3: { border: 'border-orange-400/50 dark:border-orange-600/50', icon: <Medal size={15} className="text-orange-500" />, score: 'text-orange-600 dark:text-orange-400' },
                };
                const c = colors[place];
                return (
                  <div
                    key={idx}
                    className={cn(
                      'rounded-xl border bg-[var(--color-bg)] p-4 text-center relative',
                      c.border,
                      r.isMe && 'ring-2 ring-[var(--color-accent)]'
                    )}
                  >
                    <div className="absolute top-2 left-2">{c.icon}</div>
                    <div className="flex flex-col items-center pt-2">
                      <Avatar name={r.fullName} size="md" className="mb-2" />
                      <div className="font-semibold text-xs truncate w-full text-center leading-tight">
                        {r.fullName}
                        {r.isMe && <span className="block text-[var(--color-accent)] text-[10px]">Siz</span>}
                      </div>
                      <div className={cn('text-2xl font-bold mt-1', c.score)}>{r.avgPct}%</div>
                      <div className="text-[10px] text-[var(--color-fg-muted)]">{r.count} ta test</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Rest of list */}
          {rows.length > 3 && (
            <Card padding="none" className="overflow-hidden mb-3">
              <ul className="divide-y divide-[var(--color-border-subtle)]">
                {rows.slice(3, 20).map((r, i) => (
                  <li
                    key={r.studentId}
                    className={cn(
                      'flex items-center justify-between px-4 py-3',
                      r.isMe && 'bg-indigo-50 dark:bg-indigo-950/30'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 text-center text-sm font-mono text-[var(--color-fg-muted)]">{i + 4}</span>
                      <Avatar name={r.fullName} size="sm" />
                      <span className="font-medium text-sm truncate">{r.fullName}</span>
                      {r.isMe && <Badge variant="primary" size="xs">Siz</Badge>}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-bold text-sm">{r.avgPct}%</div>
                      <div className="text-xs text-[var(--color-fg-muted)]">{r.count} ta</div>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* My position if below top 20 */}
          {myRank >= 20 && (
            <Card className="border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm text-[var(--color-fg-muted)]">{myRank + 1}</span>
                  <Avatar name={rows[myRank].fullName} size="sm" />
                  <span className="font-medium text-sm">Siz</span>
                </div>
                <div className="font-bold text-sm">{rows[myRank].avgPct}%</div>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
