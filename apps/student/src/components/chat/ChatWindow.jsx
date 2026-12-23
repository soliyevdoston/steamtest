'use client';
import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Send, Smile, Pencil, Trash2, Check, X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/utils';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';

// ── Stickers ──────────────────────────────────────────────────────────────────
export const STICKERS = [
  { id: 's1',  e: '😀' }, { id: 's2',  e: '😂' }, { id: 's3',  e: '🥹' },
  { id: 's4',  e: '😍' }, { id: 's5',  e: '🤔' }, { id: 's6',  e: '😎' },
  { id: 's7',  e: '🥳' }, { id: 's8',  e: '😴' }, { id: 's9',  e: '😤' },
  { id: 's10', e: '🤩' }, { id: 's11', e: '👍' }, { id: 's12', e: '👏' },
  { id: 's13', e: '🙏' }, { id: 's14', e: '💪' }, { id: 's15', e: '✌️' },
  { id: 's16', e: '❤️' }, { id: 's17', e: '🔥' }, { id: 's18', e: '⭐' },
  { id: 's19', e: '🎉' }, { id: 's20', e: '📚' }, { id: 's21', e: '✅' },
  { id: 's22', e: '😮' }, { id: 's23', e: '🤣' }, { id: 's24', e: '🫡' },
  { id: 's25', e: '🏆' }, { id: 's26', e: '😭' }, { id: 's27', e: '🫠' },
  { id: 's28', e: '🤯' }, { id: 's29', e: '😬' }, { id: 's30', e: '🫶' },
];

function stickerEmoji(id) {
  return STICKERS.find((s) => s.id === id)?.e ?? '🙂';
}

// ── Date helpers ──────────────────────────────────────────────────────────────
function dayKey(d) {
  const dt = new Date(d);
  return `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
}
function dateLabel(d) {
  const dt = new Date(d);
  const today = new Date();
  const yest = new Date(today); yest.setDate(yest.getDate() - 1);
  if (dayKey(dt) === dayKey(today)) return 'Bugun';
  if (dayKey(dt) === dayKey(yest))  return 'Kecha';
  return dt.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long' });
}
function timeStr(d) {
  return new Date(d).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
}

// ── Group consecutive messages ────────────────────────────────────────────────
function groupMessages(messages) {
  const rows = [];
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const prev = messages[i - 1];
    const next = messages[i + 1];
    const samePrev = prev && prev.senderId === msg.senderId && !prev.isDeleted &&
      (new Date(msg.createdAt) - new Date(prev.createdAt)) < 120_000;
    const sameNext = next && next.senderId === msg.senderId && !next.isDeleted &&
      (new Date(next.createdAt) - new Date(msg.createdAt)) < 120_000;
    const newDay = !prev || dayKey(msg.createdAt) !== dayKey(prev.createdAt);
    rows.push({ msg, isFirst: !samePrev, isLast: !sameNext, newDay });
  }
  return rows;
}

// ── Bubble tail SVGs ──────────────────────────────────────────────────────────
function TailOwn() {
  return (
    <span
      className="absolute -right-[6px] bottom-0 w-3 h-3 bg-indigo-600"
      style={{ clipPath: 'polygon(0 0, 100% 100%, 0 100%)' }}
    />
  );
}
function TailOther() {
  return (
    <span
      className="absolute -left-[6px] bottom-0 w-3 h-3 bg-[var(--tg-bubble-other,#e5e7eb)] dark:bg-[var(--tg-bubble-other-dark,#374151)]"
      style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
    />
  );
}

// ── Single message bubble ─────────────────────────────────────────────────────
function Bubble({ msg, isOwn, isFirst, isLast, isAdmin, onEdit, onDelete }) {
  const [ctx, setCtx] = useState(false);   // context menu visible
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(msg.text);
  const inputRef = useRef(null);
  const ctxRef = useRef(null);

  useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);

  // Close context menu on outside click
  useEffect(() => {
    if (!ctx) return;
    const h = (e) => { if (!ctxRef.current?.contains(e.target)) setCtx(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ctx]);

  const canEdit   = isOwn && msg.type === 'text' && !msg.isDeleted;
  const canDelete = (isOwn || isAdmin) && !msg.isDeleted;

  if (msg.isDeleted) {
    return (
      <div className={cn('flex', isOwn ? 'justify-end' : 'justify-start', 'mb-0.5')}>
        <span className="text-xs italic text-[var(--color-fg-subtle)] px-2">xabar o'chirildi</span>
      </div>
    );
  }

  const isSticker = msg.type === 'sticker';

  return (
    <div className={cn('flex items-end gap-1.5 mb-0.5 group', isOwn ? 'flex-row-reverse' : 'flex-row')}>
      {/* Avatar — only on last in group */}
      {!isOwn && (
        <div className="w-7 shrink-0">
          {isLast && <Avatar name={msg.senderName} size="xs" />}
        </div>
      )}

      {/* Bubble */}
      <div className={cn('flex flex-col max-w-[72%] sm:max-w-[60%]', isOwn ? 'items-end' : 'items-start')}>
        {isFirst && !isOwn && (
          <span className="text-[11px] font-medium text-indigo-500 mb-0.5 ml-3">{msg.senderName}</span>
        )}

        <div className="relative flex items-end gap-1">
          {/* Context menu trigger — right side for own, left for others */}
          {(canEdit || canDelete) && (
            <div className={cn(
              'opacity-0 group-hover:opacity-100 transition-opacity',
              isOwn ? 'order-first' : 'order-last'
            )}>
              <div className="relative" ref={ctxRef}>
                <button
                  onClick={() => setCtx((v) => !v)}
                  className="w-6 h-6 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center text-[var(--color-fg-muted)] hover:bg-black/20"
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                    <circle cx="6" cy="2" r="1.2"/><circle cx="6" cy="6" r="1.2"/><circle cx="6" cy="10" r="1.2"/>
                  </svg>
                </button>
                {ctx && (
                  <div className={cn(
                    'absolute z-50 bottom-7 bg-[var(--color-bg)] border border-[var(--color-border)] rounded-xl shadow-xl py-1 min-w-[130px]',
                    isOwn ? 'right-0' : 'left-0'
                  )}>
                    {canEdit && (
                      <button
                        onClick={() => { setEditing(true); setEditText(msg.text); setCtx(false); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-[var(--color-bg-muted)] text-[var(--color-fg)]"
                      >
                        <Pencil size={13} /> Tahrirlash
                      </button>
                    )}
                    {canDelete && (
                      <button
                        onClick={() => { onDelete(msg.id); setCtx(false); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-[var(--color-bg-muted)] text-[var(--color-danger)]"
                      >
                        <Trash2 size={13} /> O'chirish
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* The actual bubble */}
          <div className={cn(
            'relative',
            isSticker
              ? 'px-1 py-0.5'
              : cn(
                  'px-3 py-2 rounded-2xl text-sm break-words leading-relaxed',
                  isOwn
                    ? 'bg-indigo-600 text-white rounded-br-sm'
                    : 'bg-gray-100 dark:bg-zinc-700 text-[var(--color-fg)] rounded-bl-sm'
                )
          )}>
            {/* Tail */}
            {isLast && !isSticker && (isOwn ? <TailOwn /> : <TailOther />)}

            {/* Content */}
            {editing ? (
              <div className="flex items-center gap-1.5 min-w-[180px]">
                <input
                  ref={inputRef}
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { onEdit(msg.id, editText); setEditing(false); }
                    if (e.key === 'Escape') setEditing(false);
                  }}
                  className="flex-1 bg-white/20 rounded px-1.5 py-0.5 text-sm text-white outline-none min-w-0"
                />
                <button onClick={() => { onEdit(msg.id, editText); setEditing(false); }}>
                  <Check size={13} className="text-white/90 hover:text-white" />
                </button>
                <button onClick={() => setEditing(false)}>
                  <X size={13} className="text-white/60 hover:text-white" />
                </button>
              </div>
            ) : isSticker ? (
              <span style={{ fontSize: '3rem', lineHeight: 1, display: 'block' }}>
                {stickerEmoji(msg.text)}
              </span>
            ) : (
              <span>{msg.text}</span>
            )}

            {/* Timestamp + edited inside bubble */}
            {!isSticker && (
              <span className={cn(
                'inline-flex items-center gap-1 text-[10px] ml-2 float-right mt-1 -mb-0.5 select-none',
                isOwn ? 'text-white/60' : 'text-[var(--color-fg-subtle)]'
              )}>
                {msg.editedAt && <span>tahrirlandi ·</span>}
                {timeStr(msg.createdAt)}
              </span>
            )}
          </div>
        </div>

        {/* Sticker timestamp below */}
        {isSticker && (
          <span className="text-[10px] text-[var(--color-fg-subtle)] mt-0.5 mx-1">
            {timeStr(msg.createdAt)}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Main ChatWindow ───────────────────────────────────────────────────────────
export function ChatWindow({ roomId, myId, isAdmin = false, placeholder = 'Xabar yozing...' }) {
  const [messages, setMessages]       = useState([]);
  const [text, setText]               = useState('');
  const [showStickers, setShowStickers] = useState(false);
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  const scroll = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Load history
  useEffect(() => {
    if (!roomId) return;
    setMessages([]);
    api.get(`/api/chat/messages?roomId=${encodeURIComponent(roomId)}`)
      .then(({ data }) => { setMessages(data); setTimeout(scroll, 60); })
      .catch(() => {});
  }, [roomId, scroll]);

  // Socket
  useEffect(() => {
    if (!roomId) return;
    const socket = getSocket();
    socket.emit('chat:join', { roomId });

    const onMsg     = (m) => { if (m.roomId === roomId) { setMessages((p) => [...p, m]); setTimeout(scroll, 30); } };
    const onEdited  = (m) => { if (m.roomId === roomId) setMessages((p) => p.map((x) => x.id === m.id ? m : x)); };
    const onDeleted = ({ messageId }) => setMessages((p) => p.map((x) => x.id === messageId ? { ...x, isDeleted: true } : x));

    socket.on('chat:message', onMsg);
    socket.on('chat:edited',  onEdited);
    socket.on('chat:deleted', onDeleted);
    return () => {
      socket.off('chat:message', onMsg);
      socket.off('chat:edited',  onEdited);
      socket.off('chat:deleted', onDeleted);
    };
  }, [roomId, scroll]);

  const send = () => {
    const t = text.trim();
    if (!t || !roomId) return;
    getSocket().emit('chat:send', { roomId, text: t, type: 'text' });
    setText('');
    inputRef.current?.focus();
  };

  const sendSticker = (id) => {
    if (!roomId) return;
    getSocket().emit('chat:send', { roomId, text: id, type: 'sticker' });
    setShowStickers(false);
  };

  const handleEdit   = (id, t) => getSocket().emit('chat:edit',   { messageId: id, text: t });
  const handleDelete = (id)    => {
    if (!confirm("Xabarni o'chirishga ishonchingiz komilmi?")) return;
    getSocket().emit('chat:delete', { messageId: id });
  };

  const rows = useMemo(() => groupMessages(messages), [messages]);

  if (!roomId) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-[var(--color-fg-muted)]">
        Chat tanlang
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div
        className="flex-1 overflow-y-auto px-4 py-3"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(99,102,241,0.04) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      >
        {rows.length === 0 && (
          <div className="text-center text-xs text-[var(--color-fg-muted)] mt-10">
            Hali xabar yo'q. Birinchi xabar yozing! 👋
          </div>
        )}

        {rows.map(({ msg, isFirst, isLast, newDay }) => (
          <div key={msg.id}>
            {/* Date separator */}
            {newDay && (
              <div className="flex justify-center my-4">
                <span className="text-[11px] bg-black/10 dark:bg-white/10 text-[var(--color-fg-muted)] rounded-full px-3 py-1 backdrop-blur-sm">
                  {dateLabel(msg.createdAt)}
                </span>
              </div>
            )}

            <Bubble
              msg={msg}
              isOwn={msg.senderId === myId || (isAdmin && msg.senderId === 'admin')}
              isFirst={isFirst}
              isLast={isLast}
              isAdmin={isAdmin}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Sticker picker */}
      {showStickers && (
        <div className="border-t border-[var(--color-border)] bg-[var(--color-bg-subtle)] p-3">
          <div className="grid grid-cols-10 gap-1">
            {STICKERS.map((s) => (
              <button
                key={s.id}
                onClick={() => sendSticker(s.id)}
                className="text-2xl hover:scale-125 transition-transform rounded-lg p-0.5 hover:bg-[var(--color-bg-muted)]"
              >
                {s.e}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input bar */}
      <div className="border-t border-[var(--color-border)] px-3 py-2.5 flex items-center gap-2 bg-[var(--color-bg)]">
        <button
          onClick={() => setShowStickers((v) => !v)}
          className={cn(
            'shrink-0 p-2 rounded-full transition-colors',
            showStickers
              ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30'
              : 'text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] hover:bg-[var(--color-bg-muted)]'
          )}
        >
          <Smile size={20} />
        </button>

        <input
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder={placeholder}
          className="flex-1 bg-[var(--color-bg-subtle)] border border-[var(--color-border)] rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 text-[var(--color-fg)] transition-shadow"
        />

        <button
          onClick={send}
          disabled={!text.trim()}
          className={cn(
            'shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-all',
            text.trim()
              ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md hover:shadow-indigo-400/40'
              : 'bg-[var(--color-bg-muted)] text-[var(--color-fg-subtle)] cursor-default'
          )}
        >
          <Send size={15} className={text.trim() ? 'translate-x-px' : ''} />
        </button>
      </div>
    </div>
  );
}
