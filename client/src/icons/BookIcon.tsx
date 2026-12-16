type BookIconProps = { className?: string };

// Open book, for the knowledge base.
export const BookIcon = ({ className }: BookIconProps) => {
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
      <path d="M12 7v13" />
      <path d="M12 7c-1.5-1.6-3.8-2.5-8-2.5v13c4.2 0 6.5.9 8 2.5 1.5-1.6 3.8-2.5 8-2.5v-13c-4.2 0-6.5.9-8 2.5Z" />
    </svg>
  );
};
