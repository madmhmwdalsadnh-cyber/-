import { useEffect, useState } from 'react';
import { Trophy, X } from 'lucide-react';
import { getShopItemOrDefault } from '../game/catalog';
import type { LeaderboardRecord } from '../game/types';
import { PlayerAvatar } from './PlayerAvatar';

interface LeaderboardModalProps {
  open: boolean;
  onClose: () => void;
  fetchLeaderboard: () => Promise<LeaderboardRecord[]>;
}

export function LeaderboardModal({
  open,
  onClose,
  fetchLeaderboard,
}: LeaderboardModalProps) {
  const [rows, setRows] = useState<LeaderboardRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError(null);
    fetchLeaderboard()
      .then((data) => {
        if (active) setRows(data);
      })
      .catch(() => {
        if (active) setError('تعذّر تحميل لوحة المتصدرين حالياً.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, fetchLeaderboard]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2434]/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#FAF7F2] border border-[#D9D0BE] shadow-xl overflow-hidden animate-risha-pop">
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#E5DEC9]">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#C98A18]" />
            <h2 id="leaderboard-title" className="font-display text-xl font-bold text-[#1C2434]">
              لوحة المتصدرين
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق لوحة المتصدرين"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5A6272] hover:bg-[#F3EDE0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 max-h-[70vh] overflow-y-auto studio-scroll">
          {loading ? (
            <p className="text-center py-10 text-sm text-[#5A6272]">جارٍ تحميل الترتيب…</p>
          ) : error ? (
            <p className="text-center py-10 text-sm text-[#B8321A]">{error}</p>
          ) : rows.length === 0 ? (
            <div className="py-10 text-center flex flex-col gap-2">
              <p className="text-sm font-medium text-[#1C2434]">لا توجد نتائج مسجلة بعد.</p>
              <p className="text-xs text-[#5A6272]">
                سجّل الدخول بحساب Google من الملف الشخصي لتظهر نقاطك في الترتيب العام.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {rows.map((row, idx) => {
                const title = getShopItemOrDefault(row.titleId, 'title');
                return (
                  <div
                    key={row.userId}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#E2DAC8]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono-num text-sm font-bold shrink-0 ${
                          idx === 0
                            ? 'bg-[#FDF1CF] text-[#9A680E]'
                            : idx === 1
                              ? 'bg-[#ECEFF3] text-[#434D5E]'
                              : idx === 2
                                ? 'bg-[#F8E7DA] text-[#924E22]'
                                : 'text-[#6B7280]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <PlayerAvatar
                        avatarId={row.avatarId}
                        frameId={row.frameId}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#1C2434] truncate">
                          {row.nickname}
                        </div>
                        <div className="text-xs text-[#5A6272]">
                          {title.name} · {row.totalWins} فوز
                        </div>
                      </div>
                    </div>
                    <div className="text-left shrink-0">
                      <div className="font-mono-num text-base font-bold text-[#1C2434]">
                        {row.totalScore}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">نقطة</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
