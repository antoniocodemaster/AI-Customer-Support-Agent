// Every line here must match server/knowledge/, so the page and the agent never disagree.
const POLICIES = [
  {
    title: "Free shipping over $50",
    body: "Standard 3–5 business days to the US and Canada. Express in 1–2 days for $14.99.",
  },
  {
    title: "30-day returns",
    body: "Send it back in its original packaging within 30 days of delivery for a full refund.",
  },
  {
    title: "1-year warranty",
    body: "Every product is covered against manufacturing defects for a year from delivery.",
  },
];

export const PolicyStrip = () => {
  return (
    <section id="policies" className="scroll-mt-20 border-y border-slate-200 bg-slate-50">
      <div className="grid gap-8 px-6 lg:px-12 2xl:px-20 py-12 sm:grid-cols-3">
        {POLICIES.map((p) => (
          <div key={p.title}>
            <h3 className="font-semibold text-slate-900">{p.title}</h3>
            <p className="mt-2 text-sm text-slate-600">{p.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
