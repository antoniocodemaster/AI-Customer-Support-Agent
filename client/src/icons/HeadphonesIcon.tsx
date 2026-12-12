import { useSvgId } from "../utils/useSvgId";

type HeadphonesIconProps = { className?: string };

export const HeadphonesIcon = ({ className }: HeadphonesIconProps) => {
  const id = useSvgId();

  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Wireless headphones">
      <defs>
        <linearGradient id={`${id}-cup`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#818cf8" />
          <stop offset="1" stopColor="#4338ca" />
        </linearGradient>
        <linearGradient id={`${id}-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#64748b" />
          <stop offset="1" stopColor="#334155" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="110" rx="36" ry="4" fill="#0f172a" opacity="0.15" />
      {/* Headband with a soft highlight */}
      <path
        d="M26 66 C26 24 94 24 94 66"
        fill="none"
        stroke={`url(#${id}-band)`}
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M36 42 C46 30 74 30 84 42"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.3"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Sliders */}
      <rect x="22" y="58" width="8" height="12" rx="3" fill="#cbd5e1" />
      <rect x="90" y="58" width="8" height="12" rx="3" fill="#cbd5e1" />
      {/* Cushions, behind the cups */}
      <rect x="36" y="68" width="12" height="30" rx="6" fill="#1e293b" />
      <rect x="72" y="68" width="12" height="30" rx="6" fill="#1e293b" />
      {/* Ear cups */}
      <rect x="14" y="64" width="28" height="40" rx="13" fill={`url(#${id}-cup)`} />
      <rect x="78" y="64" width="28" height="40" rx="13" fill={`url(#${id}-cup)`} />
      <rect x="19" y="71" width="4" height="24" rx="2" fill="#ffffff" opacity="0.3" />
      <rect x="83" y="71" width="4" height="24" rx="2" fill="#ffffff" opacity="0.3" />
      <circle cx="30" cy="84" r="3.5" fill="#ffffff" opacity="0.35" />
      <circle cx="94" cy="84" r="3.5" fill="#ffffff" opacity="0.35" />
    </svg>
  );
};
