'use client';
import { useEffect, useState } from 'react';
import { Users, User, ChevronRight } from 'lucide-react';
import api from '@/lib/api';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/utils';

export default function AdminChatPage() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeRoom, setActiveRoom] = useState(null); // { roomId, label }

  useEffect(() => {
    api.get('/api/chat/groups')
      .then(({ data }) => setGroups(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const NavItem = ({ label, sub, roomId, icon: Icon, avatar }) => {
    const isActive = activeRoom?.roomId === roomId;
    return (
      <button
        onClick={() => setActiveRoom({ roomId, label })}
        className={cn(
          'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all',
          isActive
            ? 'bg-indigo-600 text-white'
            : 'hover:bg-[var(--color-bg-muted)] text-[var(--color-fg)]'
        )}
      >
        {avatar ? (
          <Avatar name={avatar} size="sm" className="shrink-0" />
        ) : Icon ? (
          <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center shrink-0',
            isActive ? 'bg-white/20' : 'bg-[var(--color-bg-muted)]'
          )}>
            <Icon size={15} className={isActive ? 'text-white' : 'text-[var(--color-fg-muted)]'} />
          </div>
        ) : null}
        <div className="flex-1 min-w-0">
          <div className={cn('text-sm font-medium truncate', isActive ? 'text-white' : '')}>{label}</div>
          {sub && <div className={cn('text-xs truncate', isActive ? 'text-white/70' : 'text-[var(--color-fg-muted)]')}>{sub}</div>}
        </div>
        <ChevronRight size={13} className={isActive ? 'text-white/60' : 'text-[var(--color-fg-subtle)]'} />
      </button>
    );
  };

  return (
    <div className="flex h-[calc(100vh-7rem)] rounded-2xl border border-[var(--color-border)] overflow-hidden bg-[var(--color-bg)]">
      {/* Sidebar */}
      <div className="w-64 shrink-0 border-r border-[var(--color-border)] flex flex-col bg-[var(--color-bg-subtle)] overflow-y-auto">
        <div className="px-4 py-3 border-b border-[var(--color-border)]">
          <h2 className="font-semibold text-sm">Chat</h2>
          <p className="text-xs text-[var(--color-fg-muted)] mt-0.5">Guruhlar va o'quvchilar</p>
        </div>

        {loading ? (
          <div className="p-3 space-y-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-10 rounded-xl bg-[var(--color-bg-muted)] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="p-2 space-y-4">
            {groups.map((group) => (
              <div key={group.id}>
                {/* Group chat */}
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-fg-subtle)] mb-1">
                  {group.name}
                </div>
                <NavItem
                  label="Guruh chati"
                  sub={`${group.students.length} ta o'quvchi`}
                  roomId={`group:${group.id}`}
                  icon={Users}
                />

                {/* Direct chats per student */}
                {group.students.length > 0 && (
                  <div className="mt-1 space-y-0.5">
                    {group.students.map((s) => (
                      <NavItem
                        key={s.id}
                        label={s.fullName}
                        sub={`@${s.username}`}
                        roomId={`direct:${s.id}`}
                        avatar={s.fullName}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}

            {groups.length === 0 && (
              <p className="text-xs text-[var(--color-fg-muted)] text-center py-4">
                Hali guruh yo'q
              </p>
            )}
          </div>
        )}
      </div>

      {/* Chat window */}
      <div className="flex-1 flex flex-col min-w-0">
        {activeRoom ? (
          <>
            <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center gap-2 bg-[var(--color-bg)]">
              <div className="font-medium text-sm">{activeRoom.label}</div>
              <span className="text-xs text-[var(--color-fg-muted)]">— {activeRoom.roomId}</span>
            </div>
            <ChatWindow
              roomId={activeRoom.roomId}
              myId="admin"
              isAdmin={true}
              placeholder="Xabar yozing..."
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-[var(--color-fg-muted)]">
            <Users size={40} className="opacity-30" />
            <p className="text-sm">Chap paneldan guruh yoki o'quvchi tanlang</p>
          </div>
        )}
      </div>
    </div>
  );
}
