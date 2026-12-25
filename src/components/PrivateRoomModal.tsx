import { useEffect, useState } from 'react';
import { Lock, Globe, RefreshCw, Users, X } from 'lucide-react';
import type {
  PublicRoomSummary,
  RoomSettings,
  WordCategoryId,
} from '../game/types';
import { getCategoryLabel, WORD_CATEGORIES } from '../game/words';
import { validateRoomCode } from '../game/rules';

interface PrivateRoomModalProps {
  open: boolean;
  onClose: () => void;
  publicRooms: PublicRoomSummary[];
  onRefreshRooms: () => void;
  onCreateRoom: (settings: Partial<RoomSettings>) => void;
  onJoinRoom: (code: string) => void;
  defaultNickname: string;
}

const PHASE_LABELS: Record<PublicRoomSummary['phase'], string> = {
  waiting: 'في الانتظار',
  choosing: 'اختيار كلمة',
  drawing: 'قيد اللعب',
  round_end: 'نهاية جولة',
  game_over: 'انتهت المباراة',
};

export function PrivateRoomModal({
  open,
  onClose,
  publicRooms,
  onRefreshRooms,
  onCreateRoom,
  onJoinRoom,
  defaultNickname,
}: PrivateRoomModalProps) {
  const [tab, setTab] = useState<'create' | 'join' | 'public'>('create');
  const [roomName, setRoomName] = useState('');
  const [isPrivate, setIsPrivate] = useState(true);
  const [totalRounds, setTotalRounds] = useState(3);
  const [drawTimeSec, setDrawTimeSec] = useState(60);
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [category, setCategory] = useState<WordCategoryId>('all');
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      onRefreshRooms();
      setJoinError(null);
    }
  }, [open, onRefreshRooms]);

  if (!open) return null;

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!validateRoomCode(cleaned)) {
      setJoinError('أدخل رمز غرفة صحيح مكوّن من 4 إلى 8 أحرف أو أرقام.');
      return;
    }
    setJoinError(null);
    onJoinRoom(cleaned);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateRoom({
      roomName: roomName.trim() || `غرفة ${defaultNickname || 'ريشة'}`,
      isPrivate,
      totalRounds,
      drawTimeSec,
      maxPlayers,
      category,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2434]/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#FAF7F2] border border-[#D9D0BE] shadow-xl overflow-hidden animate-risha-pop">
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#E5DEC9]">
          <h2 id="room-modal-title" className="font-display text-xl font-bold text-[#1C2434]">
            الغرف الخاصة والعامة
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5A6272] hover:bg-[#F3EDE0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#ECE5D6]">
            {[
              { id: 'create' as const, label: 'إنشاء غرفة' },
              { id: 'join' as const, label: 'دخول برمز' },
              { id: 'public' as const, label: 'غرف عامة' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`py-2 px-3 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.id
                    ? 'bg-white text-[#1C2434] shadow-xs'
                    : 'text-[#5A6272] hover:text-[#1C2434]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6">
          {tab === 'create' && (
            <form onSubmit={handleCreateSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="room-name" className="text-xs font-medium text-[#4B5364]">
                  اسم الغرفة
                </label>
                <input
                  id="room-name"
                  type="text"
                  maxLength={28}
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder={`غرفة ${defaultNickname || 'الأصدقاء'}`}
                  className="px-3.5 py-2.5 rounded-xl bg-white border border-[#D4CBB7] text-sm text-[#1C2434]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIsPrivate(true)}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    isPrivate
                      ? 'bg-[#1C2434] text-white border-[#1C2434]'
                      : 'bg-white text-[#4B5364] border-[#D4CBB7]'
                  }`}
                >
                  <Lock className="w-4 h-4" />
                  <span>خاصة بالرمز</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrivate(false)}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    !isPrivate
                      ? 'bg-[#0E8275] text-white border-[#0E8275]'
                      : 'bg-white text-[#4B5364] border-[#D4CBB7]'
                  }`}
                >
                  <Globe className="w-4 h-4" />
                  <span>عامة للجميع</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#4B5364]">
                  <span>عدد الجولات</span>
                  <select
                    value={totalRounds}
                    onChange={(e) => setTotalRounds(Number(e.target.value))}
                    className="px-3 py-2.5 rounded-xl bg-white border border-[#D4CBB7] text-sm text-[#1C2434]"
                  >
                    {[2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} جولات
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#4B5364]">
                  <span>وقت الرسم</span>
                  <select
                    value={drawTimeSec}
                    onChange={(e) => setDrawTimeSec(Number(e.target.value))}
                    className="px-3 py-2.5 rounded-xl bg-white border border-[#D4CBB7] text-sm text-[#1C2434]"
                  >
                    {[45, 60, 80, 100].map((s) => (
                      <option key={s} value={s}>
                        {s} ثانية
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#4B5364]">
                  <span>تصنيف الكلمات</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as WordCategoryId)}
                    className="px-3 py-2.5 rounded-xl bg-white border border-[#D4CBB7] text-sm text-[#1C2434]"
                  >
                    {WORD_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1.5 text-xs font-medium text-[#4B5364]">
                  <span>الحد الأقصى للاعبين</span>
                  <select
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(Number(e.target.value))}
                    className="px-3 py-2.5 rounded-xl bg-white border border-[#D4CBB7] text-sm text-[#1C2434]"
                  >
                    {[4, 6, 8, 10, 12].map((n) => (
                      <option key={n} value={n}>
                        {n} لاعبين
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <button
                type="submit"
                className="mt-1 py-3 rounded-xl bg-[#D9482E] hover:bg-[#BE3B24] text-white font-display font-bold text-base transition-colors cursor-pointer"
              >
                إنشاء الغرفة الآن
              </button>
            </form>
          )}

          {tab === 'join' && (
            <form onSubmit={handleJoinSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="join-room-code" className="text-xs font-medium text-[#4B5364]">
                  رمز الغرفة
                </label>
                <input
                  id="join-room-code"
                  type="text"
                  dir="ltr"
                  maxLength={8}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="AB34K"
                  className="px-4 py-3 rounded-xl bg-white border border-[#D4CBB7] text-center font-mono-num text-2xl tracking-[0.22em] text-[#1C2434] uppercase"
                />
                {joinError && (
                  <p className="text-xs text-[#B8321A] font-medium">{joinError}</p>
                )}
              </div>
              <button
                type="submit"
                className="py-3 rounded-xl bg-[#1C2434] hover:bg-[#2A354A] text-white font-display font-bold text-base transition-colors cursor-pointer"
              >
                انضمام للغرفة
              </button>
            </form>
          )}

          {tab === 'public' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#5A6272]">
                  الغرف المتاحة الآن ({publicRooms.length})
                </span>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C2434] hover:text-[#D9482E] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>تحديث</span>
                </button>
              </div>

              {publicRooms.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center gap-2 border border-dashed border-[#D9D0BE] rounded-xl bg-white">
                  <p className="text-sm text-[#4B5364]">لا توجد غرف عامة مفتوحة حالياً.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPrivate(false);
                      setTab('create');
                    }}
                    className="text-xs font-semibold text-[#D9482E] hover:underline cursor-pointer"
                  >
                    أنشئ أول غرفة عامة الآن
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2 max-h-64 overflow-y-auto studio-scroll">
                  {publicRooms.map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#E2DAC8]"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#1C2434] truncate">
                          {r.roomName}
                        </div>
                        <div className="text-xs text-[#5A6272] flex items-center gap-2">
                          <span>{getCategoryLabel(r.category)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{PHASE_LABELS[r.phase]}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono-num">
                            <Users className="w-3.5 h-3.5" />
                            {r.playerCount}/{r.maxPlayers}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinRoom(r.code)}
                        className="px-4 py-2 rounded-lg bg-[#0E8275] hover:bg-[#0B6D62] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        دخول
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
