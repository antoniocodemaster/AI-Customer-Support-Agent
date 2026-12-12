import { useSvgId } from "../utils/useSvgId";

type UsbCableIconProps = { className?: string };

// Unicode has no USB-C emoji (🔌 is a wall plug), so the cable is drawn here instead.
export const UsbCableIcon = ({ className }: UsbCableIconProps) => {
  const id = useSvgId();

  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="USB-C cable">
      <defs>
        <linearGradient id={`${id}-metal`} x1="0" x2="1">
          <stop offset="0" stopColor="#94a3b8" />
          <stop offset="0.45" stopColor="#f1f5f9" />
          <stop offset="1" stopColor="#64748b" />
        </linearGradient>
        <linearGradient id={`${id}-body`} x1="0" x2="1">
          <stop offset="0" stopColor="#475569" />
          <stop offset="0.4" stopColor="#334155" />
          <stop offset="1" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <g transform="rotate(35 32 32)">
        {/* Cable */}
        <path
          d="M32 44 C32 54 22 54 20 60 S26 70 30 68"
          fill="none"
          stroke="#1e293b"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Strain relief */}
        <rect x="28.5" y="36" width="7" height="9" rx="2.5" fill="#1e293b" />
        {/* Housing */}
        <rect x="24" y="16" width="16" height="22" rx="4" fill={`url(#${id}-body)`} />
        <rect x="27" y="19" width="2" height="15" rx="1" fill="#ffffff" opacity="0.18" />
        {/* Metal connector with the oval USB-C port */}
        <rect x="26.5" y="6" width="11" height="11" rx="2.5" fill={`url(#${id}-metal)`} />
        <rect x="29" y="8.5" width="6" height="4" rx="2" fill="#334155" />
      </g>
    </svg>
  );
};
