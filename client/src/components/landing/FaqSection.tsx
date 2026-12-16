import type { StorePolicy } from "../../api/storePolicy";
import { useChatStore } from "../../store/chatStore";
import { useStorefrontStore } from "../../store/storefrontStore";
import { formatPrice } from "../../utils/format";

type Faq = { question: string; answer: string | ((policy: StorePolicy) => string) };

// The numbers come from the same database values the agent's documents use. The rest restates
// those documents: after changing one of these rules in the admin panel, change it here too.
const FAQS: Faq[] = [
  {
    question: "How long does shipping take, and what does it cost?",
    answer: (p) =>
      `Standard shipping takes ${p.standardShippingDays} business days and is free on orders over ${formatPrice(p.freeShippingMinimum)} (a flat ${formatPrice(p.standardShippingFee)} otherwise). Express takes ${p.expressShippingDays} business days for ${formatPrice(p.expressShippingFee)}. Orders placed before 2 p.m. ET on a business day ship the same day.`,
  },
  {
    question: "Do you ship to Canada?",
    answer:
      "Yes, we ship to the United States and Canada. Prices are in US dollars, and the carrier may charge Canadian customers import duties on delivery.",
  },
  {
    question: "Can I cancel my order?",
    answer:
      "Orders that are still processing can be cancelled for a full refund. Once an order has shipped, it has to be returned instead.",
  },
  {
    question: "Can I return headphones I've already opened?",
    answer: (p) =>
      `For hygiene reasons, opened headphones and earbuds can only be returned if they're defective. Everything else can come back within ${p.returnWindowDays} days of delivery, in its original packaging.`,
  },
  {
    question: "When do I get my refund?",
    answer: (p) =>
      `Refunds go back to your original payment method within ${p.refundDays} business days after our warehouse receives the item. Return shipping is free for defective items and ${formatPrice(p.returnShippingFee)} otherwise.`,
  },
  {
    question: "What does the warranty cover?",
    answer: (p) =>
      `Every product has a ${p.warrantyYears}-year limited warranty against manufacturing defects, from the delivery date. Accidental damage, water damage and normal wear aren't covered.`,
  },
];

const UNAVAILABLE = "We can't show this answer right now. Please try again in a minute.";

const answerText = ({ answer }: Faq, policy?: StorePolicy) => {
  if (typeof answer === "string") return answer;
  return policy ? answer(policy) : UNAVAILABLE;
};

// Native <details>/<summary>: keyboard accessible and opens without any JavaScript or state.
export const FaqSection = () => {
  const openWidget = useChatStore((s) => s.openWidget);
  const policy = useStorefrontStore((s) => s.policy);

  return (
    <section id="faq" className="page-container scroll-mt-20 py-16">
      <div className="grid gap-10 lg:grid-cols-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Frequently asked questions
          </h2>
          <p className="mt-3 text-slate-600">
            Can't find what you need? Our assistant knows all of this, and can check your order too.
          </p>
          <button
            onClick={openWidget}
            className="mt-6 rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            Ask our assistant
          </button>
        </div>
        <div className="divide-y divide-slate-200 border-y border-slate-200 lg:col-span-2">
          {FAQS.map((f) => (
            <details key={f.question} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium text-slate-900 [&::-webkit-details-marker]:hidden">
                {f.question}
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180 motion-reduce:transition-none"
                >
                  <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" />
                </svg>
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-slate-600">{answerText(f, policy)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};
