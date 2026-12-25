interface RishaLogoProps {
  size?: 'sm' | 'lg';
  className?: string;
}

export function RishaLogo({ size = 'lg', className = '' }: RishaLogoProps) {
  const isLg = size === 'lg';
  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={isLg ? 54 : 34}
        height={isLg ? 54 : 34}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Dark studio ink crest */}
        <rect x="4" y="4" width="56" height="56" rx="16" fill="#1C2434" />
        {/* Warm coral paint sweep */}
        <path
          d="M15 47C22 40 31 44 43 38"
          stroke="#D9482E"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Stylised brush feather nib */}
        <path
          d="M46 14C34 15 24 23 20 38L27 42C36 37 45 28 46 14Z"
          fill="#FAF6EE"
        />
        <path
          d="M44 16L24 39"
          stroke="#1C2434"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="48" cy="46" r="4" fill="#C98A18" />
      </svg>
      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight text-[#1C2434] ${
            isLg ? 'text-5xl md:text-6xl' : 'text-2xl'
          }`}
        >
          ريشة
        </span>
      </div>
    </div>
  );
}
