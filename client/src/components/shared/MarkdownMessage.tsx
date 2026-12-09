import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

type MarkdownMessageProps = { content: string };

// Tailwind's reset strips list bullets, bold weights and link colors, so each element is styled here.
// Raw HTML in the text is not rendered (react-markdown's default), which matters because model output is untrusted.
// remark-gfm turns bare URLs into links too, since some models write them without [text](url).
const components: Components = {
  p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  ul: ({ children }) => <ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>,
  ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-indigo-600 underline hover:text-indigo-800"
    >
      {children}
    </a>
  ),
  code: ({ children }) => (
    <code className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[0.85em]">{children}</code>
  ),
};

export const MarkdownMessage = ({ content }: MarkdownMessageProps) => (
  <Markdown remarkPlugins={[remarkGfm]} components={components}>
    {content}
  </Markdown>
);
