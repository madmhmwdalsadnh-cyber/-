import { useEffect } from 'react';
import {
  CheckCircle2,
  Cloud,
  Loader2,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { PlayerAvatar } from './PlayerAvatar';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  avatarId: string;
  frameId: string;
  signingIn: boolean;
  syncing: boolean;
  authError: string | null;
  onSignIn: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onClearError: () => void;
}

function GoogleIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.84Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.28a12 12 0 0 0 0 10.78l4.01-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4.01 3.1C6.23 6.87 8.88 4.76 12 4.76Z"
      />
    </svg>
  );
}

export function AuthModal({
  open,
  onClose,
  user,
  avatarId,
  frameId,
  signingIn,
  syncing,
  authError,
  onSignIn,
  onSignOut,
  onClearError,
}: AuthModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleGoogleClick = async () => {
    const ok = await onSignIn();
    if (ok) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C2434]/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#FAF7F2] border border-[#D9D0BE] shadow-xl overflow-hidden animate-risha-pop">
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#E5DEC9]">
          <h2
            id="auth-modal-title"
            className="font-display text-xl font-bold text-[#1C2434]"
          >
            {user ? 'حسابك المسجّل' : 'تسجيل الدخول'}
          </h2>
          <button
            type="button"
            onClick={() => {
              onClearError();
              onClose();
            }}
            aria-label="إغلاق نافذة تسجيل الدخول"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5A6272] hover:bg-[#F3EDE0] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5">
          {user ? (
            <>
              <div className="flex items-center gap-4 p-4 rounded-xl bg-white border border-[#E2DAC8]">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'صورة الحساب'}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border-2 border-[#0E8275] shrink-0"
                  />
                ) : (
                  <PlayerAvatar avatarId={avatarId} frameId={frameId} size="lg" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-display text-lg font-bold text-[#1C2434] truncate">
                    {user.displayName || 'لاعب ريشة'}
                  </div>
                  <div
                    className="text-xs text-[#5A6272] truncate"
                    dir="ltr"
                  >
                    {user.email}
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#0E8275]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {syncing
                        ? 'جارٍ مزامنة بياناتك…'
                        : 'متصل ومحفوظ سحابياً عبر Google'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await onSignOut();
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-[#E5C0B8] bg-[#FDF2F0] hover:bg-[#F9E1DC] text-[#A42E18] font-semibold text-sm transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>تسجيل الخروج</span>
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-[#4B5364] leading-relaxed">
                سجّل دخولك بحساب Google الحقيقي لحفظ رصيد الكوينات والأنماط المشتراة والظهور في لوحة المتصدرين العامة عبر جميع أجهزتك.
              </p>

              <div className="flex flex-col gap-2.5 text-xs text-[#4B5364] bg-white border border-[#E5DEC9] rounded-xl p-3.5">
                <div className="flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-[#0E8275] shrink-0" />
                  <span>مزامنة تلقائية للكوينات والإطارات والخلفيات</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#1C2434] shrink-0" />
                  <span>تسجيل دخول آمن وموثّق عبر Firebase Authentication</span>
                </div>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-xl bg-[#FDF2F0] border border-[#E8C4BD] text-xs font-medium text-[#9E2A17]"
                >
                  {authError}
                </div>
              )}

              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleClick}
                className="w-full flex items-center justify-center gap-3 py-3.5 px-4 rounded-xl bg-white hover:bg-[#F5F1E8] border border-[#CBC1AC] text-[#1C2434] font-semibold text-sm shadow-xs transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-[#1C2434]" />
                    <span>جارٍ فتح نافذة Google…</span>
                  </>
                ) : (
                  <>
                    <GoogleIcon />
                    <span>المتابعة بحساب Google</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onClearError();
                  onClose();
                }}
                className="text-xs font-medium text-[#6B7280] hover:text-[#1C2434] underline-offset-4 hover:underline cursor-pointer self-center"
              >
                المتابعة كضيف مؤقتاً
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
