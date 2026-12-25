import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  DEFAULT_EQUIPPED,
  DEFAULT_OWNED_ITEMS,
  getShopItem,
  STARTER_COINS,
} from '../game/catalog';
import { sanitizeNickname } from '../game/rules';
import type {
  CosmeticSlot,
  LeaderboardRecord,
  PlayerProfile,
} from '../game/types';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import { sfxCoin } from '../utils/sound';
import { loadLocalProfile, saveLocalProfile } from '../utils/storage';

export function useProfile() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadLocalProfile());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        setSyncing(true);
        const path = `users/${nextUser.uid}`;
        try {
          const ref = doc(db, 'users', nextUser.uid);
          const snap = await getDoc(ref);
          const local = loadLocalProfile();

          if (snap.exists()) {
            const data = snap.data();
            const mergedOwned = Array.from(
              new Set([
                ...DEFAULT_OWNED_ITEMS,
                ...(Array.isArray(data.ownedItems) ? data.ownedItems : []),
              ]),
            ).slice(0, 80);
            const loaded: PlayerProfile = {
              ownerId: nextUser.uid,
              nickname:
                sanitizeNickname(
                  String(data.nickname || nextUser.displayName || local.nickname || 'فنان'),
                ) || 'فنان',
              coins: Math.max(0, Math.floor(Number(data.coins) || 0)),
              totalWins: Math.max(0, Math.floor(Number(data.totalWins) || 0)),
              totalGames: Math.max(0, Math.floor(Number(data.totalGames) || 0)),
              totalCorrectGuesses: Math.max(
                0,
                Math.floor(Number(data.totalCorrectGuesses) || 0),
              ),
              totalScore: Math.max(0, Math.floor(Number(data.totalScore) || 0)),
              ownedItems: mergedOwned,
              equipped: {
                ...DEFAULT_EQUIPPED,
                ...(data.equipped && typeof data.equipped === 'object'
                  ? data.equipped
                  : {}),
              },
            };
            setProfile(loaded);
            saveLocalProfile(loaded);
          } else {
            const initialNick =
              sanitizeNickname(
                local.nickname || nextUser.displayName || 'فنان',
              ) || 'فنان';
            const fresh: PlayerProfile = {
              ownerId: nextUser.uid,
              nickname: initialNick,
              coins: Math.max(STARTER_COINS, local.coins),
              totalWins: local.totalWins,
              totalGames: local.totalGames,
              totalCorrectGuesses: local.totalCorrectGuesses,
              totalScore: local.totalScore,
              ownedItems: Array.from(
                new Set([...DEFAULT_OWNED_ITEMS, ...local.ownedItems]),
              ).slice(0, 80),
              equipped: { ...DEFAULT_EQUIPPED, ...local.equipped },
            };
            await setDoc(ref, {
              ...fresh,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'leaderboard', nextUser.uid), {
              userId: nextUser.uid,
              nickname: fresh.nickname,
              totalWins: fresh.totalWins,
              totalScore: fresh.totalScore,
              avatarId: fresh.equipped.avatar,
              frameId: fresh.equipped.frame,
              titleId: fresh.equipped.title,
              updatedAt: serverTimestamp(),
            });
            setProfile(fresh);
            saveLocalProfile(fresh);
          }
        } catch (err) {
          console.warn('Cloud profile sync skipped:', err);
          if (err instanceof Error && err.message.includes('permission')) {
            handleFirestoreError(err, OperationType.GET, path);
          }
        } finally {
          setSyncing(false);
        }
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const persistProfile = useCallback(
    async (
      next: PlayerProfile,
      updateLeaderboard = false,
    ): Promise<void> => {
      saveLocalProfile(next);
      if (!user || !user.emailVerified) return;
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          nickname: sanitizeNickname(next.nickname) || 'فنان',
          coins: Math.max(0, Math.floor(next.coins)),
          totalWins: Math.max(0, Math.floor(next.totalWins)),
          totalGames: Math.max(0, Math.floor(next.totalGames)),
          totalCorrectGuesses: Math.max(
            0,
            Math.floor(next.totalCorrectGuesses),
          ),
          totalScore: Math.max(0, Math.floor(next.totalScore)),
          ownedItems: Array.from(new Set(next.ownedItems)).slice(0, 80),
          equipped: next.equipped,
          updatedAt: serverTimestamp(),
        });
        if (updateLeaderboard) {
          await setDoc(
            doc(db, 'leaderboard', user.uid),
            {
              userId: user.uid,
              nickname: sanitizeNickname(next.nickname) || 'فنان',
              totalWins: Math.max(0, Math.floor(next.totalWins)),
              totalScore: Math.max(0, Math.floor(next.totalScore)),
              avatarId: next.equipped.avatar,
              frameId: next.equipped.frame,
              titleId: next.equipped.title,
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user],
  );

  const setNickname = useCallback(
    (raw: string) => {
      const cleaned = sanitizeNickname(raw);
      setProfile((prev) => {
        const next = { ...prev, nickname: cleaned };
        saveLocalProfile(next);
        return next;
      });
    },
    [],
  );

  const commitNickname = useCallback(
    (raw: string) => {
      const cleaned = sanitizeNickname(raw) || 'فنان';
      setProfile((prev) => {
        const next = { ...prev, nickname: cleaned };
        void persistProfile(next, true);
        return next;
      });
    },
    [persistProfile],
  );

  const purchaseItem = useCallback(
    (itemId: string): { ok: boolean; error?: string } => {
      const item = getShopItem(itemId);
      if (!item) return { ok: false, error: 'العنصر غير موجود.' };
      if (profile.ownedItems.includes(itemId)) {
        return { ok: false, error: 'أنت تملك هذا النمط بالفعل.' };
      }
      if (profile.coins < item.price) {
        return { ok: false, error: 'رصيد الكوينات غير كافٍ.' };
      }

      sfxCoin();
      const next: PlayerProfile = {
        ...profile,
        coins: profile.coins - item.price,
        ownedItems: [...profile.ownedItems, itemId].slice(0, 80),
        equipped: {
          ...profile.equipped,
          [item.slot]: itemId,
        },
      };
      setProfile(next);
      void persistProfile(next, true);
      return { ok: true };
    },
    [profile, persistProfile],
  );

  const equipItem = useCallback(
    (slot: CosmeticSlot, itemId: string) => {
      const item = getShopItem(itemId);
      if (!item || item.slot !== slot) return;
      if (!profile.ownedItems.includes(itemId)) return;
      const next: PlayerProfile = {
        ...profile,
        equipped: {
          ...profile.equipped,
          [slot]: itemId,
        },
      };
      setProfile(next);
      void persistProfile(next, true);
    },
    [profile, persistProfile],
  );

  const earnCoins = useCallback(
    (amount: number, extra?: { correctGuess?: boolean }) => {
      const gain = Math.max(0, Math.floor(amount));
      if (gain <= 0) return;
      sfxCoin();
      setProfile((prev) => {
        const next: PlayerProfile = {
          ...prev,
          coins: prev.coins + gain,
          totalCorrectGuesses:
            prev.totalCorrectGuesses + (extra?.correctGuess ? 1 : 0),
        };
        void persistProfile(next, false);
        return next;
      });
    },
    [persistProfile],
  );

  const recordMatchFinish = useCallback(
    (params: { coins: number; score: number; won: boolean }) => {
      setProfile((prev) => {
        const next: PlayerProfile = {
          ...prev,
          coins: prev.coins + Math.max(0, Math.floor(params.coins)),
          totalGames: prev.totalGames + 1,
          totalWins: prev.totalWins + (params.won ? 1 : 0),
          totalScore: prev.totalScore + Math.max(0, Math.floor(params.score)),
        };
        void persistProfile(next, true);
        return next;
      });
    },
    [persistProfile],
  );

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'تم حظر نافذة تسجيل الدخول من المتصفح. اسمح بالنوافذ المنبثقة ثم حاول مجدداً.',
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setAuthError('تم إغلاق نافذة Google قبل إكمال تسجيل الدخول.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'هذا النطاق غير مصرّح به حالياً في إعدادات Firebase Auth.',
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('تعذّر الاتصال بخدمة تسجيل الدخول. تحقق من الإنترنت وحاول مجدداً.');
      } else {
        setAuthError(
          'لم يكتمل تسجيل الدخول عبر Google. حاول مرة أخرى أو تابع كضيف.',
        );
      }
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async (): Promise<void> => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const fetchLeaderboard = useCallback(async (): Promise<LeaderboardRecord[]> => {
    const path = 'leaderboard';
    try {
      const q = query(
        collection(db, path),
        orderBy('totalScore', 'desc'),
        limit(20),
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          userId: d.id,
          nickname: String(data.nickname || 'فنان'),
          totalWins: Math.floor(Number(data.totalWins) || 0),
          totalScore: Math.floor(Number(data.totalScore) || 0),
          avatarId: String(data.avatarId || 'av_brush'),
          frameId: String(data.frameId || 'fr_paper'),
          titleId: String(data.titleId || 'tt_beginner'),
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  }, []);

  return {
    profile,
    user,
    authReady,
    signingIn,
    syncing,
    authError,
    setNickname,
    commitNickname,
    purchaseItem,
    equipItem,
    earnCoins,
    recordMatchFinish,
    signInWithGoogle,
    signOutUser,
    clearAuthError,
    fetchLeaderboard,
  };
}
