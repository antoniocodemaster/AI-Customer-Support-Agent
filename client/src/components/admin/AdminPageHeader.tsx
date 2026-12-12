import type { ReactNode } from "react";

type AdminPageHeaderProps = {
  title: string;
  /** One sentence on what the page is for, so a first-time visitor knows what they're looking at. */
  description: string;
  /** Optional controls shown on the right, such as a filter. */
  actions?: ReactNode;
};

export const AdminPageHeader = ({ title, description, actions }: AdminPageHeaderProps) => {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      {actions}
    </div>
  );
};
