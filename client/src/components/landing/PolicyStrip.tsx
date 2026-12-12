import { ReturnIcon } from "../../icons/ReturnIcon";
import { ShieldIcon } from "../../icons/ShieldIcon";
import { TruckIcon } from "../../icons/TruckIcon";

// Every line here must match server/knowledge/, so the page and the agent never disagree.
const POLICIES = [
  {
    Icon: TruckIcon,
    title: "Free shipping over $50",
    body: "Standard 3–5 business days to the US and Canada. Express in 1–2 days for $14.99.",
  },
  {
    Icon: ReturnIcon,
    title: "30-day returns",
    body: "Send it back in its original packaging within 30 days of delivery for a full refund.",
  },
  {
    Icon: ShieldIcon,
    title: "1-year warranty",
    body: "Every product is covered against manufacturing defects for a year from delivery.",
  },
];

export const PolicyStrip = () => {
  return (
    <section id="policies" className="scroll-mt-20 border-y border-slate-200 bg-slate-50">
      <div className="page-container grid gap-8 py-12 sm:grid-cols-3">
        {POLICIES.map(({ Icon, title, body }) => (
          <div key={title} className="flex gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 ring-1 ring-slate-200">
              <Icon className="h-6 w-6" />
            </span>
            <div>
              <h3 className="font-semibold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm text-slate-600">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
