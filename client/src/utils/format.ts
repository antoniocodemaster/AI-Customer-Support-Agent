const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

export const truncate = (text: string, max = 80) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;
