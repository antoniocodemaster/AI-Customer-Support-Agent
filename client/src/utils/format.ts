const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

// The store sells in US dollars (see the warranty and payments document in server/prisma/seed.ts).
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

/** "34.5" → "$34.50". Totals arrive as strings because the database stores them as exact decimals. */
export const formatCurrency = (amount: string) => usd.format(Number(amount));

/** "50.00" → "$50", "5.99" → "$5.99". For prices inside a sentence. */
export const formatPrice = (amount: string) => formatCurrency(amount).replace(/\.00$/, "");

export const truncate = (text: string, max = 80) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;
