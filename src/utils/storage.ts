import {
  DEFAULT_EQUIPPED,
  DEFAULT_OWNED_ITEMS,
  STARTER_COINS,
} from '../game/catalog';
import type { PlayerProfile } from '../game/types';

const PROFILE_KEY = 'risha_profile_v1';
const GALLERY_KEY = 'risha_freedraw_gallery_v1';

export interface SavedDrawing {
  id: string;
  title: string;
  dataUrl: string;
  createdAt: number;
}

export function createDefaultGuestProfile(): PlayerProfile {
  return {
    nickname: '',
    coins: STARTER_COINS,
    totalWins: 0,
    totalGames: 0,
    totalCorrectGuesses: 0,
    totalScore: 0,
    ownedItems: [...DEFAULT_OWNED_ITEMS],
    equipped: { ...DEFAULT_EQUIPPED },
  };
}

export function loadLocalProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return createDefaultGuestProfile();
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const owned = Array.isArray(parsed.ownedItems)
      ? Array.from(new Set([...DEFAULT_OWNED_ITEMS, ...parsed.ownedItems]))
      : [...DEFAULT_OWNED_ITEMS];
    return {
      nickname: typeof parsed.nickname === 'string' ? parsed.nickname.slice(0, 24) : '',
      coins:
        typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
          ? Math.max(0, Math.floor(parsed.coins))
          : STARTER_COINS,
      totalWins: Math.max(0, Math.floor(Number(parsed.totalWins) || 0)),
      totalGames: Math.max(0, Math.floor(Number(parsed.totalGames) || 0)),
      totalCorrectGuesses: Math.max(
        0,
        Math.floor(Number(parsed.totalCorrectGuesses) || 0),
      ),
      totalScore: Math.max(0, Math.floor(Number(parsed.totalScore) || 0)),
      ownedItems: owned,
      equipped: {
        ...DEFAULT_EQUIPPED,
        ...(parsed.equipped ?? {}),
      },
    };
  } catch {
    return createDefaultGuestProfile();
  }
}

export function saveLocalProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalGallery(): SavedDrawing[] {
  try {
    const raw = localStorage.getItem(GALLERY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (d): d is SavedDrawing =>
          d &&
          typeof d.id === 'string' &&
          typeof d.title === 'string' &&
          typeof d.dataUrl === 'string' &&
          d.dataUrl.startsWith('data:image/'),
      )
      .slice(0, 12);
  } catch {
    return [];
  }
}

export function saveDrawingToGallery(title: string, dataUrl: string): SavedDrawing[] {
  const existing = loadLocalGallery();
  const next: SavedDrawing[] = [
    {
      id: `dr_${Date.now()}`,
      title: title.trim().slice(0, 40) || 'رسمة جديدة',
      dataUrl,
      createdAt: Date.now(),
    },
    ...existing,
  ].slice(0, 12);
  try {
    localStorage.setItem(GALLERY_KEY, JSON.stringify(next));
  } catch {
    // If quota exceeded, keep fewer drawings
    try {
      localStorage.setItem(GALLERY_KEY, JSON.stringify(next.slice(0, 4)));
    } catch {
      // ignore
    }
  }
  return next;
}

export function deleteDrawingFromGallery(id: string): SavedDrawing[] {
  const next = loadLocalGallery().filter((d) => d.id !== id);
  try {
    localStorage.setItem(GALLERY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
