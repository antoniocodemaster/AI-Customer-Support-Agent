import { useSvgId } from "../utils/useSvgId";

type SmartWatchIconProps = { className?: string };

export const SmartWatchIcon = ({ className }: SmartWatchIconProps) => {
  const id = useSvgId();

  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Smart watch">
      <defs>
        <linearGradient id={`${id}-strap`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34d399" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
        <linearGradient id={`${id}-case`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f1f5f9" />
          <stop offset="1" stopColor="#94a3b8" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="114" rx="24" ry="3.5" fill="#0f172a" opacity="0.15" />
      {/* Straps, with holes on the lower one */}
      <rect x="44" y="6" width="32" height="34" rx="9" fill={`url(#${id}-strap)`} />
      <rect x="44" y="80" width="32" height="30" rx="9" fill={`url(#${id}-strap)`} />
      <circle cx="60" cy="94" r="1.8" fill="#064e3b" opacity="0.5" />
      <circle cx="60" cy="102" r="1.8" fill="#064e3b" opacity="0.5" />
      {/* Crown, tucked behind the case */}
      <rect x="86" y="52" width="6" height="14" rx="2.5" fill="#94a3b8" />
      {/* Case and screen */}
      <rect x="32" y="30" width="56" height="60" rx="17" fill={`url(#${id}-case)`} />
      <rect x="38" y="36" width="44" height="48" rx="12" fill="#0f172a" />
      {/* Activity rings */}
      <circle
        cx="60"
        cy="60"
        r="14"
        fill="none"
        stroke="#10b981"
        strokeOpacity="0.2"
        strokeWidth="4"
      />
      <circle
        cx="60"
        cy="60"
        r="14"
        fill="none"
        stroke="#10b981"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="64 88"
        transform="rotate(-90 60 60)"
      />
      <circle
        cx="60"
        cy="60"
        r="7.5"
        fill="none"
        stroke="#818cf8"
        strokeOpacity="0.25"
        strokeWidth="3.5"
      />
      <circle
        cx="60"
        cy="60"
        r="7.5"
        fill="none"
        stroke="#818cf8"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="30 47"
        transform="rotate(-90 60 60)"
      />
      <rect x="40" y="33" width="26" height="2" rx="1" fill="#ffffff" opacity="0.7" />
    </svg>
  );
};
