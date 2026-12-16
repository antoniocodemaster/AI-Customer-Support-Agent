import { useChatStore } from "../../store/chatStore";
import { useStorefrontStore } from "../../store/storefrontStore";
import { formatPrice } from "../../utils/format";
import { HeroProductArt } from "./HeroProductArt";

export const Hero = () => {
  const openWidget = useChatStore((s) => s.openWidget);
  const policy = useStorefrontStore((s) => s.policy);

  return (
    <section id="top" className="relative overflow-hidden bg-slate-950">
      {/* Soft color glows behind the content */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-24 h-[32rem] w-[32rem] rounded-full bg-indigo-600/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-24 h-[28rem] w-[28rem] rounded-full bg-violet-600/20 blur-3xl"
      />
      <div className="page-container relative grid items-center gap-12 py-20 md:grid-cols-2 lg:py-28">
        <div>
          <p className="text-sm font-semibold tracking-wide text-indigo-300 uppercase">
            New season, same great gear
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Everyday tech <span className="block text-indigo-300">that just works.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg text-slate-300">
            Headphones, speakers, watches and the small stuff you lose every week.{" "}
            {policy
              ? `Free standard shipping on orders over ${formatPrice(policy.freeShippingMinimum)}.`
              : "Shipping to the US and Canada."}
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href="#products"
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 shadow-sm hover:bg-indigo-50"
            >
              Shop products
            </a>
            <button
              onClick={openWidget}
              className="rounded-full px-6 py-3 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10"
            >
              Ask our assistant
            </button>
          </div>
        </div>
        <HeroProductArt />
      </div>
    </section>
  );
};
