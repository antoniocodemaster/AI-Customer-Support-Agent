import { ReturnIcon } from "../../icons/ReturnIcon";
import { ShieldIcon } from "../../icons/ShieldIcon";
import { TruckIcon } from "../../icons/TruckIcon";
import type { StorePolicy } from "../../api/storePolicy";
import { useStorefrontStore } from "../../store/storefrontStore";
import { formatPrice } from "../../utils/format";

// The numbers come from the same database values the agent's documents use, so the page and the
// agent always agree. Without them (still loading, or the API is down) the copy has no numbers.
const getPolicies = (policy?: StorePolicy) => [
  {
    Icon: TruckIcon,
    title: policy ? `Free shipping over ${formatPrice(policy.freeShippingMinimum)}` : "Shipping",
    body: policy
      ? `Standard ${policy.standardShippingDays} business days to the US and Canada. Express in ${policy.expressShippingDays} days for ${formatPrice(policy.expressShippingFee)}.`
      : "Standard and express delivery to the US and Canada.",
  },
  {
    Icon: ReturnIcon,
    title: policy ? `${policy.returnWindowDays}-day returns` : "Returns",
    body: policy
      ? `Send it back in its original packaging within ${policy.returnWindowDays} days of delivery for a full refund.`
      : "Send it back in its original packaging for a full refund.",
  },
  {
    Icon: ShieldIcon,
    title: policy ? `${policy.warrantyYears}-year warranty` : "Warranty",
    body: "Every product is covered against manufacturing defects, starting on the delivery date.",
  },
];

export const PolicyStrip = () => {
  const policy = useStorefrontStore((s) => s.policy);

  return (
    <section id="policies" className="scroll-mt-20 border-y border-slate-200 bg-slate-50">
      <div className="page-container grid gap-8 py-12 sm:grid-cols-3">
        {getPolicies(policy).map(({ Icon, title, body }, i) => (
          <div key={i} className="flex gap-4">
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
