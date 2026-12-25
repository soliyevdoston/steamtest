'use client';
import { useEffect, useState } from 'react';
import { Users, User } from 'lucide-react';
import api from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { PageHeader } from '@/components/ui/PageHeader';
import { cn } from '@/lib/utils';

export default function StudentChatPage() {
  const [activeTab, setActiveTab] = useState(null); // roomId or 'direct'
  const [student, setStudent] = useState(null);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    const u = getStoredUser();
    setStudent(u);
    if (u?.id) {
      api.get('/api/student/me')
        .then(({ data }) => {
          setProfile(data);
          // Auto-select first group chat, or direct if no groups
          const firstGroup = data.groups?.[0];
          if (firstGroup) setActiveTab(`group:${firstGroup.id}`);
          else setActiveTab('direct');
        })
        .catch(() => {});
    }
  }, []);

  const studentId = student?.id;
  const groups = profile?.groups || [];

  const directRoomId = studentId ? `direct:${studentId}` : null;
  const activeRoomId = activeTab === 'direct' ? directRoomId : activeTab;

  // Build tab list
  const tabs = [
    ...groups.map((g) => ({
      id: `group:${g.id}`,
      label: groups.length === 1 ? 'Guruh chati' : g.name,
      icon: Users,
    })),
    { id: 'direct', label: "O'qituvchi bilan", icon: User },
  ];

  const activePlaceholder = activeTab === 'direct'
    ? "O'qituvchiga xabar yozing..."
    : 'Guruhga xabar yozing...';

  return (
    <div className="max-w-3xl flex flex-col" style={{ height: 'calc(100vh - 7rem)' }}>
      <PageHeader title="Chat" description="O'qituvchi va guruh bilan muloqot" />

      <div className="flex-1 flex flex-col rounded-2xl border border-[var(--color-border)] overflow-hidden bg-[var(--color-bg)]">
        {/* Tabs */}
        <div className="flex border-b border-[var(--color-border)] bg-[var(--color-bg-subtle)] overflow-x-auto">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={cn(
                  'flex-shrink-0 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors whitespace-nowrap',
                  isActive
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
        ) : !activeRoomId ? (
          <div className="flex-1 flex items-center justify-center text-sm text-[var(--color-fg-muted)]">
            Guruhga kiritilmagan
          </div>
        ) : (
          <ChatWindow
            key={activeRoomId}
            roomId={activeRoomId}
            myId={studentId}
            isAdmin={false}
            placeholder={activePlaceholder}
          />
        )}
      </div>
    </div>
  );
}
