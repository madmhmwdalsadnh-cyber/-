import { useCallback, useEffect, useState } from 'react';
import { Coins } from 'lucide-react';
import { getShopItem } from './game/catalog';
import { sanitizeNickname } from './game/rules';
import type { CosmeticSlot, RoomSettings } from './game/types';
import { useGameSocket } from './hooks/useGameSocket';
import { useProfile } from './hooks/useProfile';
import { loadSavedMute, setSoundMuted } from './utils/sound';
import { AuthModal } from './components/AuthModal';
import { FreeDrawStudio } from './components/FreeDrawStudio';
import { GameRoomView } from './components/GameRoomView';
import { LeaderboardModal } from './components/LeaderboardModal';
import { PrivateRoomModal } from './components/PrivateRoomModal';
import { ShopAndProfileView } from './components/ShopAndProfileView';
import { TitleScreen } from './components/TitleScreen';

type AppView = 'title' | 'room' | 'freedraw' | 'shop' | 'profile';

interface ToastItem {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error' | 'coin';
}

export default function App() {
  const [view, setView] = useState<AppView>('title');
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => loadSavedMute());
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const {
    profile,
    user,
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
  } = useProfile();

  const pushToast = useCallback(
    (text: string, tone: ToastItem['tone'] = 'info') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    [],
  );

  const socket = useGameSocket({
    onCoinsEarned: (amount, reason) => {
      earnCoins(amount, {
        correctGuess: reason.includes('تخمين صحيح'),
      });
    },
    onMatchReward: (payload) => {
      recordMatchFinish({
        coins: payload.coins,
        score: payload.score,
        won: payload.won,
      });
      pushToast(
        payload.won
          ? `فزت بالمركز الأول! +${payload.coins} كوين مكافأة`
          : `انتهت المباراة (المركز ${payload.placement}) · +${payload.coins} كوين`,
        'coin',
      );
    },
    onToast: pushToast,
  });

  // Switch into room view whenever server assigns a room
  useEffect(() => {
    if (socket.room && view !== 'room') {
      setShowRoomModal(false);
      setView('room');
    }
  }, [socket.room, view]);

  // Mirror state machine to document.body.dataset.state for testing & accessibility
  useEffect(() => {
    if (view === 'title') {
      document.body.dataset.state = 'title';
    } else if (view === 'room') {
      document.body.dataset.state =
        socket.room?.phase === 'game_over' ? 'gameover' : 'playing';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [view, socket.room?.phase]);

  // Support ?autostart=1 to jump straight into Free Draw or Quick Match
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setView('freedraw');
    }
  }, []);

  // Support Enter shortcut from title screen when not typing in an input
  useEffect(() => {
    if (view !== 'title' || showRoomModal || showLeaderboard || showAuthModal) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const nick = sanitizeNickname(profile.nickname) || 'فنان';
        if (!profile.nickname) commitNickname(nick);
        socket.quickMatch(nick, profile.equipped);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, showRoomModal, showLeaderboard, showAuthModal, profile, commitNickname, socket]);

  const effectiveNick = () => {
    const cleaned = sanitizeNickname(profile.nickname);
    if (cleaned) return cleaned;
    const fallback = 'فنان';
    commitNickname(fallback);
    return fallback;
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const handleQuickMatch = () => {
    socket.quickMatch(effectiveNick(), profile.equipped);
  };

  const handleCreateRoom = (settings: Partial<RoomSettings>) => {
    socket.createRoom(effectiveNick(), profile.equipped, settings);
  };

  const handleJoinRoom = (code: string) => {
    socket.joinRoom(code, effectiveNick(), profile.equipped);
  };

  const handleLeaveRoom = () => {
    socket.leaveRoom();
    setView('title');
  };

  const handleEquip = (slot: CosmeticSlot, itemId: string) => {
    equipItem(slot, itemId);
    if (socket.room) {
      socket.syncProfile(effectiveNick(), {
        ...profile.equipped,
        [slot]: itemId,
      });
    }
  };

  const handleBuy = (itemId: string) => {
    const res = purchaseItem(itemId);
    const bought = getShopItem(itemId);
    if (res.ok && socket.room && bought) {
      socket.syncProfile(effectiveNick(), {
        ...profile.equipped,
        [bought.slot]: bought.id,
      });
    }
    return res;
  };

  const handleCommitNickname = (name: string) => {
    commitNickname(name);
    if (socket.room) {
      socket.syncProfile(sanitizeNickname(name) || 'فنان', profile.equipped);
    }
  };

  return (
    <>
      {view === 'title' && (
        <TitleScreen
          profile={profile}
          user={user}
          connected={socket.connected}
          muted={muted}
          onToggleMute={handleToggleMute}
          onNicknameChange={setNickname}
          onNicknameBlur={handleCommitNickname}
          onQuickMatch={handleQuickMatch}
          onOpenPrivateRoom={() => setShowRoomModal(true)}
          onOpenFreeDraw={() => setView('freedraw')}
          onOpenShop={() => setView('shop')}
          onOpenProfile={() => setView('profile')}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenAuth={() => {
            clearAuthError();
            setShowAuthModal(true);
          }}
        />
      )}

      {view === 'freedraw' && (
        <FreeDrawStudio
          profile={profile}
          onBack={() => setView('title')}
          onToast={pushToast}
        />
      )}

      {(view === 'shop' || view === 'profile') && (
        <ShopAndProfileView
          initialTab={view}
          profile={profile}
          user={user}
          signingIn={signingIn}
          authError={authError}
          onBack={() => setView('title')}
          onNicknameChange={setNickname}
          onNicknameBlur={handleCommitNickname}
          onBuy={handleBuy}
          onEquip={handleEquip}
          onSignIn={signInWithGoogle}
          onSignOut={signOutUser}
        />
      )}

      {view === 'room' && socket.room && (
        <GameRoomView
          room={socket.room}
          profile={profile}
          muted={muted}
          onToggleMute={handleToggleMute}
          onLeave={handleLeaveRoom}
          onStartGame={socket.startGame}
          onPlayAgain={socket.playAgain}
          onChooseWord={socket.chooseWord}
          onSendChat={socket.sendChat}
          onRegisterCanvasListener={socket.registerCanvasListener}
          onStrokeStart={socket.emitStrokeStart}
          onStrokeAppend={socket.emitStrokeAppend}
          onStrokeEnd={socket.emitStrokeEnd}
          onFill={socket.emitFill}
          onUndo={socket.emitUndo}
          onClear={socket.emitClear}
          onToast={pushToast}
        />
      )}

      <PrivateRoomModal
        open={showRoomModal}
        onClose={() => setShowRoomModal(false)}
        publicRooms={socket.publicRooms}
        onRefreshRooms={socket.refreshRooms}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        defaultNickname={profile.nickname}
      />

      <LeaderboardModal
        open={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        fetchLeaderboard={fetchLeaderboard}
      />

      <AuthModal
        open={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        user={user}
        avatarId={profile.equipped.avatar}
        frameId={profile.equipped.frame}
        signingIn={signingIn}
        syncing={syncing}
        authError={authError}
        onSignIn={signInWithGoogle}
        onSignOut={signOutUser}
        onClearError={clearAuthError}
      />

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-4 left-4 z-50 flex flex-col gap-2 pointer-events-none"
          aria-live="polite"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`animate-risha-pop pointer-events-auto px-4 py-2.5 rounded-xl border shadow-md text-sm font-medium flex items-center gap-2 ${
                t.tone === 'coin'
                  ? 'bg-[#FFF8E6] border-[#E0B956] text-[#7D5106]'
                  : t.tone === 'success'
                    ? 'bg-[#E6F4F2] border-[#9FD1C9] text-[#0A554C]'
                    : t.tone === 'error'
                      ? 'bg-[#FDF2F0] border-[#E5ACA1] text-[#9B2916]'
                      : 'bg-[#1C2434] border-[#1C2434] text-[#FAF6EE]'
              }`}
            >
              {t.tone === 'coin' && <Coins className="w-4 h-4 text-[#C98A18]" />}
              <span>{t.text}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
