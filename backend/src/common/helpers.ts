import { v4 as uuidv4 } from 'uuid';

export const generateId = () => uuidv4();

export const normalizePrincipal = (value = '') => String(value || '').trim().toLowerCase();

export const normalizeTestLogin = (value = '') => String(value || '').trim();

export const parseBooleanFlag = (value: any, defaultValue = false): boolean => {
  if (typeof value === 'boolean') return value;
  const n = String(value || '').trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(n)) return true;
  if (['false', '0', 'no', 'off'].includes(n)) return false;
  return Boolean(defaultValue);
};

export const normalizeQuestionLimit = (value: any, total: number | null = null): number | null => {
  const numeric = Number(value || 0);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  const rounded = Math.max(1, Math.round(numeric));
  if (Number.isFinite(total) && total > 0) return Math.min(rounded, total);
  return rounded;
};

export const shuffleArray = <T>(array: T[]): T[] => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

export const pickRandomSubset = <T>(items: T[], limit: number): T[] => {
  const total = Array.isArray(items) ? items.length : 0;
  const normalized = Number(limit || 0);
  if (!Number.isFinite(normalized) || normalized <= 0 || normalized >= total) {
    return Array.isArray(items) ? items : [];
  }
  return shuffleArray(items).slice(0, Math.min(total, Math.round(normalized)));
};

export const normalizeQuestionPayload = (questions: any[], options: { includeCorrect?: boolean } = {}): any[] => {
  const source = Array.isArray(questions) ? questions : [];
  const includeCorrect = Boolean(options?.includeCorrect);
  const usedIds = new Set<number>();
  const normalized: any[] = [];

  for (let index = 0; index < source.length; index++) {
    const rawQuestion = source[index] || {};
    const fallbackId = index + 1;
    const idRaw = Number(rawQuestion?.id);
    let safeId = Number.isFinite(idRaw) ? Math.trunc(idRaw) : fallbackId;
    if (!Number.isFinite(safeId) || safeId <= 0 || usedIds.has(safeId)) {
      safeId = fallbackId;
      while (usedIds.has(safeId)) safeId++;
    }
    usedIds.add(safeId);

    const pointsRaw = Number(rawQuestion?.points);
    const safePoints = Number.isFinite(pointsRaw) && pointsRaw > 0 ? pointsRaw : 1;

    const rawOptions = Array.isArray(rawQuestion?.options) ? rawQuestion.options : [];
    const normalizedOptions = rawOptions.map((rawOption: any) => {
      if (typeof rawOption === 'string') {
        const opt: any = { text: rawOption, imageUrl: '' };
        if (includeCorrect) opt.isCorrect = false;
        return opt;
      }
      const opt: any = { text: String(rawOption?.text || ''), imageUrl: String(rawOption?.imageUrl || '') };
      if (includeCorrect) opt.isCorrect = Boolean(rawOption?.isCorrect);
      return opt;
    });

    normalized.push({
      id: safeId,
      text: String(rawQuestion?.text || ''),
      imageUrl: String(rawQuestion?.imageUrl || ''),
      points: safePoints,
      options: normalizedOptions,
    });
  }
  return normalized;
};

export const generateStudentCredentials = (fullName: string): { username: string; plainPass: string } => {
  const namePart = fullName
    .toLowerCase()
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9.]/g, '')
    .slice(0, 15) || 'student';
  const suffix = Math.floor(1000 + Math.random() * 9000);
  const username = `${namePart}${suffix}`;
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  let pass = '';
  for (let i = 0; i < 8; i++) pass += chars[Math.floor(Math.random() * chars.length)];
  return { username, plainPass: pass };
};
