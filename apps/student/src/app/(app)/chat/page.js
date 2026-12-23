'use client';
import { useEffect, useState } from 'react';
import { Users, User } from 'lucide-react';
import api from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { PageHeader } from '@/components/ui/PageHeader';
import { cn } from '@/lib/utils';

const TABS = [
  { id: 'group', label: 'Guruh chati', icon: Users },
  { id: 'direct', label: 'Admin bilan', icon: User },
];

export default function StudentChatPage() {
  const [tab, setTab] = useState('group');
  const [student, setStudent] = useState(null);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    const u = getStoredUser();
    setStudent(u);
    if (u?.id) {
      api.get('/api/student/me').then(({ data }) => setProfile(data)).catch(() => {});
    }
  }, []);

  const studentId = student?.id;
  const groupId = profile?.groupId || student?.groupId;

  const groupRoomId = groupId ? `group:${groupId}` : null;
  const directRoomId = studentId ? `direct:${studentId}` : null;
  const activeRoomId = tab === 'group' ? groupRoomId : directRoomId;

  return (
    <div className="max-w-3xl flex flex-col" style={{ height: 'calc(100vh - 7rem)' }}>
      <PageHeader title="Chat" description="O'qituvchi va guruh bilan muloqot" />

      <div className="flex-1 flex flex-col rounded-2xl border border-[var(--color-border)] overflow-hidden bg-[var(--color-bg)]">
        {/* Tabs */}
        <div className="flex border-b border-[var(--color-border)] bg-[var(--color-bg-subtle)]">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors',
                  tab === t.id
                    ? 'text-indigo-600 border-b-2 border-indigo-600 bg-[var(--color-bg)]'
                    : 'text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]'
                )}
              >
                <Icon size={15} />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Chat */}
        {!studentId ? (
          <div className="flex-1 flex items-center justify-center text-sm text-[var(--color-fg-muted)]">
            Yuklanmoqda...
          </div>
        ) : !groupId && tab === 'group' ? (
          <div className="flex-1 flex items-center justify-center text-sm text-[var(--color-fg-muted)]">
            Guruhga kiritilmagan
          </div>
        ) : (
          <ChatWindow
            roomId={activeRoomId}
            myId={studentId}
            isAdmin={false}
            placeholder={tab === 'group' ? 'Guruhga xabar yozing...' : "Admin ga xabar yozing..."}
          />
        )}
      </div>
    </div>
  );
}
