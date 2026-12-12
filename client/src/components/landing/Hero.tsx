import { useChatStore } from "../../store/chatStore";

export const Hero = () => {
  const openWidget = useChatStore((s) => s.openWidget);

  return (
    <section id="top" className="bg-gradient-to-br from-indigo-50 via-white to-indigo-100">
      <div className="page-container grid items-center gap-12 py-16 md:grid-cols-2 lg:py-24">
        <div>
          <p className="text-sm font-semibold tracking-wide text-indigo-600 uppercase">
            New season, same great gear
          </p>
          <h2 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Everyday tech that just works.
          </h2>
          <p className="mt-5 max-w-md text-lg text-slate-600">
            Headphones, speakers, watches and the small stuff you lose every week. Free standard
            shipping on orders over $50.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#products"
              className="rounded-full bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Shop products
            </a>
            <button
              onClick={openWidget}
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 ring-1 ring-slate-300 hover:bg-slate-50"
            >
              Track an order
            </button>
          </div>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-sm md:mr-4 xl:max-w-md">
          <div className="absolute inset-0 rotate-6 rounded-3xl bg-indigo-200" />
          <div className="absolute inset-0 flex items-center justify-center rounded-3xl bg-white text-8xl shadow-xl ring-1 ring-slate-200">
            <span role="img" aria-label="Headphones">
              🎧
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
