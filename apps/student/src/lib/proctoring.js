let warningCount = 0;
let onViolation = null;
let listeners = [];
const MAX_WARNINGS = 3;
const COOLDOWN_MS = 1200;
let lastViolation = 0;

const trigger = (reason) => {
  const now = Date.now();
  if (now - lastViolation < COOLDOWN_MS) return;
  lastViolation = now;
  warningCount++;
  if (onViolation) onViolation({ reason, count: warningCount, exceeded: warningCount >= MAX_WARNINGS });
};

const handleKeyDown = (e) => {
  const ctrl = e.ctrlKey || e.metaKey;
  const blocked = ['c','v','x','a','p','s','u'].includes(e.key.toLowerCase());
  if (ctrl && blocked) { e.preventDefault(); trigger(`Ctrl+${e.key.toUpperCase()} bloklandi`); return; }
  if (e.key === 'F12') { e.preventDefault(); trigger('DevTools bloklandi'); }
};

const handleContextMenu = (e) => { e.preventDefault(); trigger('O\'ng tugma bloklandi'); };

const handleVisibility = () => { if (document.hidden) trigger('Tab almashtirildi'); };

const handleFullscreenChange = () => {
  if (!document.fullscreenElement) trigger('Toʻliq ekran chiqildi');
};

export const startProctoring = ({ onWarn, enforceFullscreen = false } = {}) => {
  warningCount = 0;
  onViolation = onWarn;
  lastViolation = 0;

  listeners = [
    ['keydown', handleKeyDown],
    ['contextmenu', handleContextMenu],
    ['visibilitychange', handleVisibility],
    ['fullscreenchange', handleFullscreenChange],
  ];
  listeners.forEach(([ev, fn]) => document.addEventListener(ev, fn));

  if (enforceFullscreen && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
};

export const stopProctoring = () => {
  listeners.forEach(([ev, fn]) => document.removeEventListener(ev, fn));
  listeners = [];
  onViolation = null;
  warningCount = 0;
};

export const getWarningCount = () => warningCount;
