import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Coins,
  LogIn,
  LogOut,
  ShoppingBag,
  User as UserIcon,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  getShopItemOrDefault,
  SHOP_CATALOG,
  SLOT_LABELS,
  type ShopItem,
} from '../game/catalog';
import type { CosmeticSlot, PlayerProfile } from '../game/types';
import { PlayerAvatar } from './PlayerAvatar';

interface ShopAndProfileViewProps {
  initialTab: 'shop' | 'profile';
  profile: PlayerProfile;
  user: User | null;
  signingIn: boolean;
  authError: string | null;
  onBack: () => void;
  onNicknameChange: (name: string) => void;
  onNicknameBlur: (name: string) => void;
  onBuy: (itemId: string) => { ok: boolean; error?: string };
  onEquip: (slot: CosmeticSlot, itemId: string) => void;
  onSignIn: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
}

const SLOTS: CosmeticSlot[] = [
  'banner',
  'frame',
  'bubble',
  'brush',
  'title',
  'avatar',
];

export function ShopAndProfileView({
  initialTab,
  profile,
  user,
  signingIn,
  authError,
  onBack,
  onNicknameChange,
  onNicknameBlur,
  onBuy,
  onEquip,
  onSignIn,
  onSignOut,
}: ShopAndProfileViewProps) {
  const [section, setSection] = useState<'shop' | 'profile'>(initialTab);
  const [activeSlot, setActiveSlot] = useState<CosmeticSlot>('banner');
  const [feedback, setFeedback] = useState<{
    text: string;
    tone: 'ok' | 'err';
  } | null>(null);

  const bannerItem = getShopItemOrDefault(profile.equipped.banner, 'banner');
  const bubbleItem = getShopItemOrDefault(profile.equipped.bubble, 'bubble');
  const titleItem = getShopItemOrDefault(profile.equipped.title, 'title');
  const brushItem = getShopItemOrDefault(profile.equipped.brush, 'brush');

  const visibleItems = SHOP_CATALOG.filter((item) => {
    if (item.slot !== activeSlot) return false;
    if (section === 'profile') {
      return profile.ownedItems.includes(item.id);
    }
    return true;
  });

  const handleAction = (item: ShopItem) => {
    const owned = profile.ownedItems.includes(item.id);
    if (owned) {
      onEquip(item.slot, item.id);
      setFeedback({ text: `تم تفعيل "${item.name}".`, tone: 'ok' });
      return;
    }
    const res = onBuy(item.id);
    if (res.ok) {
      setFeedback({ text: `مبارك! اشتريت وفعّلت "${item.name}".`, tone: 'ok' });
    } else {
      setFeedback({
        text: res.error ?? 'رصيد الكوينات غير كافٍ.',
        tone: 'err',
      });
    }
  };

  return (
    <div className="min-h-screen studio-grain flex flex-col">
      {/* Compact studio top bar */}
      <div className="sticky top-0 z-20 bg-[#F7F3EB]/95 border-b border-[#DDD4C2] px-4 sm:px-8 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#D9D0BE] text-sm font-medium text-[#1C2434] hover:bg-[#F1EBE0] whitespace-nowrap cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>رجوع</span>
            </button>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EAE2D3]">
              <button
                type="button"
                onClick={() => setSection('shop')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  section === 'shop'
                    ? 'bg-white text-[#1C2434] shadow-xs'
                    : 'text-[#5A6272] hover:text-[#1C2434]'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>المتجر</span>
              </button>
              <button
                type="button"
                onClick={() => setSection('profile')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  section === 'profile'
                    ? 'bg-white text-[#1C2434] shadow-xs'
                    : 'text-[#5A6272] hover:text-[#1C2434]'
                }`}
              >
                <UserIcon className="w-4 h-4" />
                <span>ملفي</span>
              </button>
            </div>
          </div>

          <div
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#D9D0BE] text-[#8E5E0A] font-mono-num font-semibold text-sm shrink-0"
            aria-label={`رصيد الكوينات ${profile.coins}`}
          >
            <Coins className="w-4 h-4 text-[#C98A18]" />
            <span>{profile.coins}</span>
            <span className="font-sans text-xs font-medium text-[#5A6272]">كوين</span>
          </div>
        </div>
      </div>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 py-6 flex flex-col gap-6">
        {/* Live Profile Preview Card */}
        <section className="studio-card rounded-2xl overflow-hidden">
          <div className="relative h-32 sm:h-40 overflow-hidden">
            {bannerItem.bannerImage ? (
              <img
                src={bannerItem.bannerImage}
                alt={bannerItem.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.28]"
              />
            ) : (
              <div
                className="w-full h-full border-b border-[#E3DAC8]"
                style={{ background: bannerItem.previewBg ?? '#EFE9DC' }}
              />
            )}
            {bannerItem.bannerImage && (
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent"
                aria-hidden="true"
              />
            )}
            <div className="absolute bottom-3 right-5 left-5 flex items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <PlayerAvatar
                  avatarId={profile.equipped.avatar}
                  frameId={profile.equipped.frame}
                  size="xl"
                  className="shadow-md"
                />
                <div
                  className={`pb-1 ${
                    bannerItem.bannerImage
                      ? 'text-white drop-shadow-sm'
                      : 'text-[#1C2434]'
                  }`}
                >
                  <div className="font-display text-2xl font-bold leading-tight">
                    {profile.nickname || 'فنان جديد'}
                  </div>
                  <div
                    className={`text-xs sm:text-sm ${
                      bannerItem.bannerImage ? 'text-white/90' : 'text-[#5A6272]'
                    }`}
                  >
                    {titleItem.name} · فرشاة: {brushItem.name}
                  </div>
                </div>
              </div>
              <div
                className="hidden sm:block rounded-xl px-3.5 py-2 text-xs font-medium border shadow-sm"
                style={{
                  backgroundColor: bubbleItem.bubbleBg,
                  color: bubbleItem.bubbleText,
                  borderColor: bubbleItem.bubbleBorder,
                }}
              >
                معاينة رسالتك في الدردشة!
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div>
                <div className="text-xs text-[#6B7280]">النقاط الكلية</div>
                <div className="font-mono-num text-lg font-bold text-[#1C2434]">
                  {profile.totalScore}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">الانتصارات</div>
                <div className="font-mono-num text-lg font-bold text-[#1C2434]">
                  {profile.totalWins}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">تخمينات صحيحة</div>
                <div className="font-mono-num text-lg font-bold text-[#0E8275]">
                  {profile.totalCorrectGuesses}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">مباريات مكتملة</div>
                <div className="font-mono-num text-lg font-bold text-[#1C2434]">
                  {profile.totalGames}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {user ? (
                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline text-xs text-[#5A6272]" dir="ltr">
                    {user.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#D9D0BE] text-xs font-medium text-[#1C2434] hover:bg-[#F3EDE0] cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>تسجيل الخروج</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void onSignIn()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C2434] hover:bg-[#2A354A] text-white text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  <LogIn className="w-4 h-4" />
                  <span>
                    {signingIn
                      ? 'جارٍ تسجيل الدخول…'
                      : 'تسجيل الدخول بحساب Google'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {section === 'profile' && (
            <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-[#EEE7D8] flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex flex-col gap-1 flex-1 max-w-xs">
                <label
                  htmlFor="profile-nick-input"
                  className="text-xs font-medium text-[#5A6272]"
                >
                  تعديل الاسم المعروض
                </label>
                <input
                  id="profile-nick-input"
                  type="text"
                  maxLength={24}
                  value={profile.nickname}
                  onChange={(e) => onNicknameChange(e.target.value)}
                  onBlur={(e) => onNicknameBlur(e.target.value)}
                  placeholder="اسمك في اللعبة"
                  className="px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#D4CBB7] text-sm text-[#1C2434]"
                />
              </div>
              <p className="text-xs text-[#6B7280]">
                {user
                  ? 'بياناتك والكوينات محفوظة تلقائياً في السحابة.'
                  : 'تُلعب حالياً كضيف (محفوظ محلياً). سجّل بـ Google لحفظ أنماطك عبر كل الأجهزة.'}
              </p>
            </div>
          )}

          {authError && (
            <div className="px-5 py-2.5 bg-[#FDF2F0] border-t border-[#E8C4BD] text-xs text-[#B8321A]">
              {authError}
            </div>
          )}
        </section>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`px-4 py-2.5 rounded-xl border text-sm font-medium ${
              feedback.tone === 'ok'
                ? 'bg-[#E9F5F3] border-[#A7D6CF] text-[#0A554C]'
                : 'bg-[#FDF2F0] border-[#E8C4BD] text-[#9E2A17]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Slot Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {SLOTS.map((slot) => {
            const active = activeSlot === slot;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  setActiveSlot(slot);
                  setFeedback(null);
                }}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#1C2434] text-[#FAF6EE] border-[#1C2434]'
                    : 'bg-white text-[#4B5364] border-[#DCD3C0] hover:border-[#B9AF9B]'
                }`}
              >
                {SLOT_LABELS[slot]}
              </button>
            );
          })}
        </div>

        {/* Shop / Owned Grid */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            activeSlot === 'banner' ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
          } gap-4 pb-10`}
        >
          {visibleItems.map((item) => {
            const owned = profile.ownedItems.includes(item.id);
            const equipped = profile.equipped[item.slot] === item.id;
            const affordable = profile.coins >= item.price;

            return (
              <article
                key={item.id}
                className={`studio-card rounded-2xl p-4 flex flex-col justify-between gap-4 transition-colors ${
                  equipped ? 'border-[#0E8275]' : ''
                }`}
              >
                <div className="flex flex-col gap-3">
                  {/* Visual Preview */}
                  <div className="h-24 rounded-xl overflow-hidden border border-[#E5DEC9] bg-[#F6F2EA] flex items-center justify-center">
                    {item.slot === 'banner' &&
                      (item.bannerImage ? (
                        <img
                          src={item.bannerImage}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover scale-[1.28]"
                        />
                      ) : (
                        <div
                          className="w-full h-full"
                          style={{ background: item.previewBg }}
                        />
                      ))}

                    {item.slot === 'avatar' && (
                      <PlayerAvatar avatarId={item.id} frameId={profile.equipped.frame} size="lg" />
                    )}

                    {item.slot === 'frame' && (
                      <PlayerAvatar avatarId={profile.equipped.avatar} frameId={item.id} size="lg" />
                    )}

                    {item.slot === 'bubble' && (
                      <div
                        className="px-4 py-2 rounded-xl border text-sm font-medium"
                        style={{
                          backgroundColor: item.bubbleBg,
                          color: item.bubbleText,
                          borderColor: item.bubbleBorder,
                        }}
                      >
                        أعتقد أنها قطة!
                      </div>
                    )}

                    {item.slot === 'title' && (
                      <span className="font-display text-xl font-bold text-[#1C2434]">
                        {item.name}
                      </span>
                    )}

                    {item.slot === 'brush' && (
                      <svg viewBox="0 0 220 60" className="w-full h-full px-4" aria-hidden="true">
                        <defs>
                          <linearGradient id={`grad-${item.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#D9482E" />
                            <stop offset="25%" stopColor="#EAB308" />
                            <stop offset="50%" stopColor="#0E8275" />
                            <stop offset="75%" stopColor="#2563EB" />
                            <stop offset="100%" stopColor="#C0267D" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M15 38 C55 10, 105 52, 145 26 C170 12, 190 34, 205 24"
                          fill="none"
                          stroke={
                            item.brushMode === 'rainbow'
                              ? `url(#grad-${item.id})`
                              : item.brushMode === 'gold'
                                ? '#C98A18'
                                : '#1C2434'
                          }
                          strokeWidth={item.brushMode === 'ink' ? 9 : 6}
                          strokeLinecap="round"
                          strokeDasharray={item.brushMode === 'chalk' ? '3 5' : undefined}
                        />
                      </svg>
                    )}
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-[#1C2434]">
                        {item.name}
                      </h3>
                      <span className="text-xs text-[#6B7280] shrink-0">
                        {item.rarity}
                      </span>
                    </div>
                    <p className="text-xs text-[#5A6272] mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#EEE7D8]">
                  <span className="text-sm font-mono-num font-semibold text-[#8E5E0A] inline-flex items-center gap-1">
                    {owned ? (
                      <span className="font-sans text-xs text-[#0E8275]">مملوك</span>
                    ) : (
                      <>
                        <Coins className="w-4 h-4 text-[#C98A18]" />
                        {item.price}
                      </>
                    )}
                  </span>

                  <button
                    type="button"
                    disabled={equipped || (!owned && !affordable)}
                    onClick={() => handleAction(item)}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                      equipped
                        ? 'bg-[#E6F4F2] text-[#0A554C] cursor-default'
                        : owned
                          ? 'bg-[#1C2434] hover:bg-[#2A354A] text-white'
                          : affordable
                            ? 'bg-[#D9482E] hover:bg-[#BE3B24] text-white'
                            : 'bg-[#E8E2D5] text-[#8E95A2] cursor-not-allowed'
                    }`}
                  >
                    {equipped ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>مفعّل</span>
                      </>
                    ) : owned ? (
                      <span>تفعيل</span>
                    ) : (
                      <span>شراء</span>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
