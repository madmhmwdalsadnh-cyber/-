import {
  Brush,
  Coins,
  KeyRound,
  LogIn,
  Shuffle,
  ShoppingBag,
  Trophy,
  User as UserIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import { getShopItemOrDefault } from '../game/catalog';
import type { PlayerProfile } from '../game/types';
import { PlayerAvatar } from './PlayerAvatar';
import { RishaLogo } from './RishaLogo';

interface TitleScreenProps {
  profile: PlayerProfile;
  user: FirebaseUser | null;
  connected: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onNicknameChange: (name: string) => void;
  onNicknameBlur: (name: string) => void;
  onQuickMatch: () => void;
  onOpenPrivateRoom: () => void;
  onOpenFreeDraw: () => void;
  onOpenShop: () => void;
  onOpenProfile: () => void;
  onOpenLeaderboard: () => void;
  onOpenAuth: () => void;
}

export function TitleScreen({
  profile,
  user,
  muted,
  onToggleMute,
  onNicknameChange,
  onNicknameBlur,
  onQuickMatch,
  onOpenPrivateRoom,
  onOpenFreeDraw,
  onOpenShop,
  onOpenProfile,
  onOpenLeaderboard,
  onOpenAuth,
}: TitleScreenProps) {
  const titleItem = getShopItemOrDefault(profile.equipped.title, 'title');

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#F7F3EB] flex flex-col">
      {/* Illustrated Gouache Key-Art Backdrop */}
      <img
        src="/src/assets/images/title_studio_bg_1798196453893.jpg"
        alt="خلفية مرسم فني بأدوات رسم وألوان غواش دافئة"
        referrerPolicy="no-referrer"
        className="pointer-events-none select-none fixed inset-0 w-full h-full object-cover object-center"
      />
      {/* Gentle light veil for crisp contrast across all viewports */}
      <div
        className="pointer-events-none fixed inset-0 bg-gradient-to-l from-[#F7F3EB]/92 via-[#F7F3EB]/75 to-[#F7F3EB]/10 lg:from-[#F7F3EB]/80 lg:via-[#F7F3EB]/45 lg:to-transparent"
        aria-hidden="true"
      />

      {/* Minimal Top Utility Bar */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-5 sm:px-8 pt-5 pb-2">
        <button
          type="button"
          onClick={user ? onOpenAuth : onOpenProfile}
          className="flex items-center gap-3 rounded-xl bg-white/95 border border-[#D9D0BE] px-3 py-1.5 shadow-xs hover:border-[#B9AF9B] transition-colors cursor-pointer min-w-0"
        >
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || profile.nickname || 'حسابك'}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border-2 border-[#0E8275] shrink-0"
            />
          ) : (
            <PlayerAvatar
              avatarId={profile.equipped.avatar}
              frameId={profile.equipped.frame}
              size="sm"
            />
          )}
          <div className="text-right leading-tight min-w-0">
            <div className="text-sm font-semibold text-[#1C2434] max-w-[140px] truncate">
              {profile.nickname || user?.displayName || 'فنان جديد'}
            </div>
            <div className="text-xs text-[#5A6272] flex items-center gap-1.5 whitespace-nowrap">
              <span className="truncate max-w-[90px]">
                {user ? 'حساب Google' : titleItem.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono-num text-[#9A680E] font-semibold">
                <Coins className="w-3.5 h-3.5" />
                {profile.coins}
              </span>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {!user && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C2434] hover:bg-[#2A354A] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>تسجيل الدخول</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenShop}
            className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/95 border border-[#D9D0BE] text-sm font-medium text-[#1C2434] hover:border-[#B9AF9B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#C98A18]" />
            <span>المتجر</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className="w-10 h-10 rounded-xl bg-white/95 border border-[#D9D0BE] flex items-center justify-center text-[#1C2434] hover:border-[#B9AF9B] transition-colors shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Asymmetric Hero Region (Centered Inside Calm Cream Sketchpad Space on Desktop) */}
      <div className="relative z-10 flex-1 flex items-center px-5 sm:px-10 lg:pr-[20%] lg:pl-12 py-8">
        <section className="w-full max-w-xl flex flex-col gap-6 animate-risha-pop">
          <div className="flex flex-col gap-3">
            <RishaLogo size="lg" />
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#1C2434] leading-snug text-balance">
              ارسم الكلمة، خمّن بسرعة، واصعد للصدارة.
            </h1>
            <p className="text-sm sm:text-base text-[#4B5364] leading-relaxed max-w-md">
              أول من يتوقع الرسمة يربح أكبر عدد من النقاط والكوينات لتطوير ملفك الشخصي.
            </p>
          </div>

          {/* Nickname input */}
          <div className="flex flex-col gap-1.5 max-w-sm">
            <label
              htmlFor="player-nickname"
              className="text-xs font-medium text-[#4B5364]"
            >
              اسمك في اللعبة
            </label>
            <input
              id="player-nickname"
              type="text"
              maxLength={24}
              value={profile.nickname}
              onChange={(e) => onNicknameChange(e.target.value)}
              onBlur={(e) => onNicknameBlur(e.target.value)}
              placeholder="مثال: سارة أو أحمد"
              className="w-full px-4 py-3 rounded-xl bg-white border border-[#D4CBB7] text-[#1C2434] text-base font-medium placeholder:text-[#98A0AE] focus:border-[#D9482E] focus:outline-none shadow-xs"
            />
          </div>

          {/* 3 Clear Primary Modes */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-1">
            <button
              type="button"
              data-start="true"
              onClick={onQuickMatch}
              className="flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#D9482E] hover:bg-[#BE3B24] text-white font-display font-bold text-lg shadow-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <Shuffle className="w-5 h-5" />
              <span>لعب عشوائي</span>
            </button>

            <button
              type="button"
              onClick={onOpenPrivateRoom}
              className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#1C2434] hover:bg-[#2A354A] text-[#FAF6EE] font-semibold text-base shadow-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>غرفة خاصة</span>
            </button>

            <button
              type="button"
              onClick={onOpenFreeDraw}
              className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#F3EDE0] text-[#1C2434] border border-[#CEC4AF] font-semibold text-base transition-colors whitespace-nowrap cursor-pointer"
            >
              <Brush className="w-4 h-4 text-[#0E8275]" />
              <span>الرسم الحر</span>
            </button>
          </div>

          {/* Subtle Single-Line Secondary Links Row */}
          <div className="flex flex-wrap items-center gap-4 pt-1 text-sm text-[#4B5364]">
            <button
              type="button"
              onClick={onOpenShop}
              className="sm:hidden inline-flex items-center gap-1.5 hover:text-[#1C2434] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4 text-[#C98A18]" />
              <span>المتجر</span>
            </button>
            <span aria-hidden="true" className="sm:hidden text-[#C7BCA8]">·</span>
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex items-center gap-1.5 hover:text-[#1C2434] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserIcon className="w-4 h-4" />
              <span>الملف الشخصي</span>
            </button>
            <span aria-hidden="true" className="text-[#C7BCA8]">·</span>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="inline-flex items-center gap-1.5 hover:text-[#1C2434] underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-4 h-4 text-[#C98A18]" />
              <span>لوحة المتصدرين</span>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
