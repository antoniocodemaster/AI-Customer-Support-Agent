import { useSvgId } from "../utils/useSvgId";

type BluetoothSpeakerIconProps = { className?: string };

const GRILLE_ROWS = [36, 44, 52, 60, 68, 76];
const GRILLE_COLS = [44, 52, 60, 68, 76];

export const BluetoothSpeakerIcon = ({ className }: BluetoothSpeakerIconProps) => {
  const id = useSvgId();

  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Bluetooth speaker">
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fb7185" />
          <stop offset="1" stopColor="#be123c" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="112" rx="30" ry="4" fill="#0f172a" opacity="0.15" />
      {/* Carry loop */}
      <path
        d="M50 20 C50 6 70 6 70 20"
        fill="none"
        stroke="#9f1239"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Body */}
      <rect x="30" y="16" width="60" height="92" rx="26" fill={`url(#${id}-body)`} />
      <rect x="35" y="30" width="4" height="60" rx="2" fill="#ffffff" opacity="0.25" />
      {/* Grille */}
      {GRILLE_ROWS.map((y) =>
        GRILLE_COLS.map((x) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill="#4c0519" opacity="0.35" />
        )),
      )}
      {/* Volume buttons */}
      <rect x="44" y="88" width="32" height="9" rx="4.5" fill="#ffffff" opacity="0.25" />
      <path
        d="M50 92.5h4M66 92.5h4M68 90.5v4"
        stroke="#ffffff"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
};
