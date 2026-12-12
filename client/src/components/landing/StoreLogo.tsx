type StoreLogoProps = {
  /** "light" for the white header, "dark" for the dark footer: only the store name's color changes. */
  tone?: "light" | "dark";
};

// The Acme Gadgets mark and name, shared by the header and footer so they can't drift apart.
export const StoreLogo = ({ tone = "light" }: StoreLogoProps) => {
  return (
    <span className="flex items-center gap-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold tracking-tight text-white">
        AG
      </span>
      <span
        className={
          "text-lg font-semibold tracking-tight " +
          (tone === "dark" ? "text-white" : "text-slate-900")
        }
      >
        Acme Gadgets
      </span>
    </span>
  );
};
