type MessagesIconProps = { className?: string };

// Two overlapping bubbles, for the message count.
export const MessagesIcon = ({ className }: MessagesIconProps) => {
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
      <path d="M14 9h4.5A1.5 1.5 0 0 1 20 10.5V16a1.5 1.5 0 0 1-1.5 1.5H18V20l-3-2.5h-3.5A1.5 1.5 0 0 1 10 16v-1" />
      <path d="M5.5 4h7A1.5 1.5 0 0 1 14 5.5V11a1.5 1.5 0 0 1-1.5 1.5H9L6 15v-2.5h-.5A1.5 1.5 0 0 1 4 11V5.5A1.5 1.5 0 0 1 5.5 4Z" />
    </svg>
  );
};
