import { useSvgId } from "../utils/useSvgId";

type PhoneCaseIconProps = { className?: string };

export const PhoneCaseIcon = ({ className }: PhoneCaseIconProps) => {
  const id = useSvgId();

  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Phone case">
      <defs>
        <linearGradient id={`${id}-case`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fcd34d" />
          <stop offset="1" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="113" rx="28" ry="3.5" fill="#0f172a" opacity="0.15" />
      {/* Side buttons, behind the case */}
      <rect x="84" y="30" width="5" height="13" rx="2" fill="#b45309" />
      <rect x="84" y="47" width="5" height="8" rx="2" fill="#b45309" />
      {/* Case with a raised inner edge */}
      <rect x="34" y="8" width="52" height="100" rx="14" fill={`url(#${id}-case)`} />
      <rect
        x="37.5"
        y="11.5"
        width="45"
        height="93"
        rx="11"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.3"
        strokeWidth="1.5"
      />
      {/* Camera cut-out with two lenses and a flash */}
      <rect x="41" y="15" width="25" height="25" rx="8" fill="#b45309" opacity="0.55" />
      <circle cx="49" cy="23" r="4.5" fill="#1e293b" />
      <circle cx="58" cy="32" r="4.5" fill="#1e293b" />
      <circle cx="47.8" cy="21.8" r="1.3" fill="#ffffff" opacity="0.6" />
      <circle cx="56.8" cy="30.8" r="1.3" fill="#ffffff" opacity="0.6" />
      <circle cx="58" cy="22" r="2" fill="#fef3c7" />
      {/* Embossed mark */}
      <circle
        cx="60"
        cy="72"
        r="7"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.35"
        strokeWidth="2"
      />
    </svg>
  );
};
