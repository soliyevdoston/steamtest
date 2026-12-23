'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import { Send, Smile, Pencil, Trash2, Check, X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/utils';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';

export const STICKERS = [
  { id: 's1', e: '😀' }, { id: 's2', e: '😂' }, { id: 's3', e: '🥹' },
  { id: 's4', e: '😍' }, { id: 's5', e: '🤔' }, { id: 's6', e: '😎' },
  { id: 's7', e: '🥳' }, { id: 's8', e: '😴' }, { id: 's9', e: '😤' },
  { id: 's10', e: '🤩' }, { id: 's11', e: '👍' }, { id: 's12', e: '👏' },
  { id: 's13', e: '🙏' }, { id: 's14', e: '💪' }, { id: 's15', e: '✌️' },
  { id: 's16', e: '❤️' }, { id: 's17', e: '🔥' }, { id: 's18', e: '⭐' },
  { id: 's19', e: '🎉' }, { id: 's20', e: '📚' }, { id: 's21', e: '✅' },
  { id: 's22', e: '😮' }, { id: 's23', e: '🤣' }, { id: 's24', e: '🫡' },
  { id: 's25', e: '🏆' },
];

function StickerEmoji({ stickerId }) {
  const s = STICKERS.find((x) => x.id === stickerId);
  return <span style={{ fontSize: '2.8rem', lineHeight: 1 }}>{s?.e || '🙂'}</span>;
}

function MessageBubble({ msg, myId, isAdmin, onEdit, onDelete }) {
  const isOwn = msg.senderId === myId || (isAdmin && msg.senderId === 'admin');
  const [hovered, setHovered] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(msg.text);
  const inputRef = useRef(null);

  useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);

  if (msg.isDeleted) {
    return (
      <div className={cn('flex mb-1', isOwn ? 'justify-end' : 'justify-start')}>
        <span className="text-xs italic text-[var(--color-fg-subtle)] px-3 py-1">xabar o'chirildi</span>
      </div>
    );
  }

  const canEdit = isOwn && msg.type === 'text';
  const canDelete = isOwn || isAdmin;

  return (
    <div
      className={cn('flex mb-1 group', isOwn ? 'justify-end' : 'justify-start')}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); }}
    >
      {!isOwn && (
        <Avatar name={msg.senderName} size="sm" className="mr-2 mt-auto mb-0.5 shrink-0" />
      )}

      <div className={cn('flex flex-col max-w-[72%]', isOwn ? 'items-end' : 'items-start')}>
        {!isOwn && (
          <span className="text-[11px] text-[var(--color-fg-muted)] mb-0.5 ml-1">{msg.senderName}</span>
        )}

        <div className="flex items-end gap-1">
          {/* Edit/delete for own — left of bubble */}
          {isOwn && hovered && !editing && (
            <div className="flex gap-0.5 mb-1">
              {canEdit && (
                <button
                  onClick={() => { setEditing(true); setEditText(msg.text); }}
                  className="p-1 rounded text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-bg-muted)]"
                >
                  <Pencil size={12} />
                </button>
              )}
              {canDelete && (
                <button
                  onClick={() => onDelete(msg.id)}
                  className="p-1 rounded text-[var(--color-fg-muted)] hover:text-[var(--color-danger)]"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          )}

          <div
            className={cn(
              'rounded-2xl px-3 py-2 text-sm break-words',
              isOwn
                ? 'bg-indigo-600 text-white rounded-br-sm'
                : 'bg-[var(--color-bg-muted)] text-[var(--color-fg)] rounded-bl-sm',
              msg.type === 'sticker' && 'bg-transparent px-1 py-0.5'
            )}
          >
            {editing ? (
              <div className="flex items-center gap-1 min-w-[160px]">
                <input
                  ref={inputRef}
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { onEdit(msg.id, editText); setEditing(false); }
                    if (e.key === 'Escape') setEditing(false);
                  }}
                  className="flex-1 bg-white/20 rounded px-1.5 text-white text-sm outline-none min-w-0"
                />
                <button onClick={() => { onEdit(msg.id, editText); setEditing(false); }} className="text-white/80 hover:text-white"><Check size={13} /></button>
                <button onClick={() => setEditing(false)} className="text-white/60 hover:text-white"><X size={13} /></button>
              </div>
            ) : msg.type === 'sticker' ? (
              <StickerEmoji stickerId={msg.text} />
            ) : (
              msg.text
            )}
          </div>

          {/* Delete for others — right of bubble (admin only) */}
          {!isOwn && isAdmin && hovered && (
            <div className="flex gap-0.5 mb-1">
              <button
                onClick={() => onDelete(msg.id)}
                className="p-1 rounded text-[var(--color-fg-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-bg-muted)]"
              >
                <Trash2 size={12} />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 mt-0.5 mx-1">
          {msg.editedAt && <span className="text-[10px] text-[var(--color-fg-subtle)]">tahrirlandi</span>}
          <span className="text-[10px] text-[var(--color-fg-subtle)]">
            {new Date(msg.createdAt).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ChatWindow({ roomId, myId, isAdmin = false, placeholder = 'Xabar yozing...' }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [showStickers, setShowStickers] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Load history
  useEffect(() => {
    if (!roomId) return;
    setMessages([]);
    api.get(`/api/chat/messages?roomId=${roomId}`)
      .then(({ data }) => { setMessages(data); setTimeout(scrollToBottom, 50); })
      .catch(() => {});
  }, [roomId, scrollToBottom]);

  // Socket
  useEffect(() => {
    if (!roomId) return;
    const socket = getSocket();
    socket.emit('chat:join', { roomId });

    const onMsg = (msg) => {
      if (msg.roomId !== roomId) return;
      setMessages((prev) => [...prev, msg]);
      setTimeout(scrollToBottom, 30);
    };
    const onEdited = (msg) => {
      if (msg.roomId !== roomId) return;
      setMessages((prev) => prev.map((m) => m.id === msg.id ? msg : m));
    };
    const onDeleted = ({ messageId }) => {
      setMessages((prev) => prev.map((m) => m.id === messageId ? { ...m, isDeleted: true } : m));
    };

    socket.on('chat:message', onMsg);
    socket.on('chat:edited', onEdited);
    socket.on('chat:deleted', onDeleted);
    return () => {
      socket.off('chat:message', onMsg);
      socket.off('chat:edited', onEdited);
      socket.off('chat:deleted', onDeleted);
    };
  }, [roomId, scrollToBottom]);

  const send = () => {
    const t = text.trim();
    if (!t || !roomId) return;
    getSocket().emit('chat:send', { roomId, text: t, type: 'text' });
    setText('');
    inputRef.current?.focus();
  };

  const sendSticker = (stickerId) => {
    if (!roomId) return;
    getSocket().emit('chat:send', { roomId, text: stickerId, type: 'sticker' });
    setShowStickers(false);
  };

  const handleEdit = (messageId, newText) => {
    getSocket().emit('chat:edit', { messageId, text: newText });
  };

  const handleDelete = (messageId) => {
    if (!confirm('Xabarni o\'chirishga ishonchingiz komilmi?')) return;
    getSocket().emit('chat:delete', { messageId });
  };

  if (!roomId) {
    return (
      <div className="flex-1 flex items-center justify-center text-[var(--color-fg-muted)] text-sm">
        Chat tanlang
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-0.5">
        {messages.length === 0 && (
          <div className="text-center text-xs text-[var(--color-fg-muted)] mt-8">Hali xabar yo'q</div>
        )}
        {messages.map((msg) => (
          <MessageBubble
            key={msg.id}
            msg={msg}
            myId={myId}
            isAdmin={isAdmin}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Sticker picker */}
      {showStickers && (
        <div className="border-t border-[var(--color-border)] p-3 bg-[var(--color-bg-subtle)]">
          <div className="grid grid-cols-10 gap-1">
            {STICKERS.map((s) => (
              <button
                key={s.id}
                onClick={() => sendSticker(s.id)}
                className="text-2xl hover:scale-125 transition-transform p-0.5 rounded"
                title={s.e}
              >
                {s.e}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="border-t border-[var(--color-border)] p-3 flex items-center gap-2 bg-[var(--color-bg)]">
        <button
          onClick={() => setShowStickers((v) => !v)}
          className={cn(
            'p-2 rounded-lg transition-colors shrink-0',
            showStickers ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-400' : 'text-[var(--color-fg-muted)] hover:bg-[var(--color-bg-muted)]'
          )}
        >
          <Smile size={18} />
        </button>
        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder={placeholder}
          className="flex-1 bg-[var(--color-bg-subtle)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-[var(--color-fg)]"
        />
        <button
          onClick={send}
          disabled={!text.trim()}
          className="p-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
