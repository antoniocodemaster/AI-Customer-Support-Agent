type TagIconProps = { className?: string };

// Price tag, for products.
export const TagIcon = ({ className }: TagIconProps) => {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h6.4a2 2 0 0 1 1.4.6l6.1 6.1a2 2 0 0 1 0 2.8l-5.9 5.9a2 2 0 0 1-2.8 0l-6.1-6.1a2 2 0 0 1-.6-1.4V5.5Z" />
      <path d="M8.5 8.5h.01" />
    </svg>
  );
};
