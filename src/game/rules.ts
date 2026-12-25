/**
 * Pure game rules & Arabic guessing engine for Risha.
 * Zero DOM/React imports so both the server and unit tests share identical logic.
 */

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640]/g;
const NON_WORD_RE = /[^\u0621-\u064A0-9a-zA-Z\s]/g;

export function normalizeArabic(input: string): string {
  return input
    .trim()
    .replace(ARABIC_DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(NON_WORD_RE, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function stripLeadingAl(word: string): string {
  return word
    .split(' ')
    .map((part) => (part.length > 3 && part.startsWith('ال') ? part.slice(2) : part))
    .join(' ');
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export type GuessResult = 'exact' | 'close' | 'miss';

export function checkGuess(guess: string, target: string): GuessResult {
  const gNorm = normalizeArabic(guess);
  const tNorm = normalizeArabic(target);
  if (!gNorm || !tNorm) return 'miss';

  if (gNorm === tNorm) return 'exact';

  const gStripped = stripLeadingAl(gNorm);
  const tStripped = stripLeadingAl(tNorm);
  if (gStripped === tStripped) return 'exact';

  const dist = Math.min(
    levenshteinDistance(gNorm, tNorm),
    levenshteinDistance(gStripped, tStripped),
  );
  const maxLen = Math.max(gStripped.length, tStripped.length);
  const closeThreshold = maxLen <= 4 ? 1 : 2;
  if (dist > 0 && dist <= closeThreshold) {
    return 'close';
  }
  return 'miss';
}

/**
 * Strictly decreasing points by guess rank (1st > 2nd > 3rd > ...),
 * combined with a speed bonus for remaining round time.
 */
export function calculateGuesserPoints(
  rank: number,
  remainingSec: number,
  totalSec: number,
): number {
  const safeRank = Math.max(1, Math.floor(rank));
  const safeTotal = Math.max(1, totalSec);
  const ratio = Math.max(0, Math.min(1, remainingSec / safeTotal));

  const rankBaseTable: Record<number, number> = {
    1: 300,
    2: 220,
    3: 160,
    4: 120,
    5: 90,
  };
  const rankBase = rankBaseTable[safeRank] ?? Math.max(60, 120 - safeRank * 10);
  const timeBonus = Math.round(ratio * 100);
  return rankBase + timeBonus;
}

export function calculateDrawerPoints(
  correctCount: number,
  totalGuessers: number,
): number {
  if (correctCount <= 0) return 0;
  const perGuess = 45;
  const allBonus = totalGuessers > 0 && correctCount >= totalGuessers ? 80 : 0;
  return correctCount * perGuess + allBonus;
}

export function calculateRoundCoins(params: {
  role: 'guesser' | 'drawer';
  rank?: number;
  correctCount?: number;
}): number {
  if (params.role === 'guesser') {
    const r = params.rank ?? 4;
    if (r === 1) return 22;
    if (r === 2) return 15;
    if (r === 3) return 11;
    return 8;
  }
  const c = Math.max(0, params.correctCount ?? 0);
  return c > 0 ? Math.min(40, 8 + c * 6) : 0;
}

export function calculateMatchFinishCoins(
  placement: number,
  playerCount: number,
): number {
  if (playerCount <= 1) return 15;
  if (placement === 1) return 60;
  if (placement === 2) return 38;
  if (placement === 3) return 24;
  return 12;
}

export function generateWordHint(
  word: string,
  revealIndices: number[] = [],
): string {
  const revealed = new Set(revealIndices);
  const chars = Array.from(word);
  return chars
    .map((ch, idx) => {
      if (ch === ' ') return '  ';
      if (revealed.has(idx)) return ch;
      return '_';
    })
    .join(' ');
}

export function pickRevealIndices(word: string, maxReveal: number): number[] {
  const candidateIndices: number[] = [];
  Array.from(word).forEach((ch, idx) => {
    if (ch !== ' ') candidateIndices.push(idx);
  });
  if (candidateIndices.length <= 2) return [];

  const targetCount = Math.min(
    maxReveal,
    Math.max(1, Math.floor(candidateIndices.length / 2)),
  );
  const chosen: number[] = [];
  const pool = [...candidateIndices];
  for (let i = 0; i < targetCount && pool.length > 0; i += 1) {
    const pick = Math.floor(Math.random() * pool.length);
    chosen.push(pool.splice(pick, 1)[0]);
  }
  return chosen;
}

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(length = 5): string {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

export function validateRoomCode(code: string): boolean {
  return /^[A-Z0-9]{4,8}$/.test(code.trim().toUpperCase());
}

export function sanitizeNickname(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  return Array.from(cleaned).slice(0, 24).join('');
}

export function formatTimer(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
