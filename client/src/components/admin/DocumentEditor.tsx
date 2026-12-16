import { useState, type FormEvent } from "react";
import type { KnowledgeDocument } from "../../api/admin";
import { useAdminStore } from "../../store/adminStore";
import { POLICY_FIELDS } from "../../utils/policyFields";

type DocumentEditorProps = { document: KnowledgeDocument };

// Matches the limit in server/src/routes/admin.ts, which is the one that counts.
const MAX_DOCUMENT_CHARS = 10_000;

export const DocumentEditor = ({ document }: DocumentEditorProps) => {
  const [content, setContent] = useState(document.content);
  const saveDocument = useAdminStore((s) => s.saveDocument);
  const stopEditing = useAdminStore((s) => s.stopEditing);
  const isLoading = useAdminStore((s) => s.isLoading);
  const error = useAdminStore((s) => s.error);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isLoading) void saveDocument(document.id, content);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">
          {document.title} (Markdown)
        </span>
        <textarea
          required
          autoFocus
          rows={16}
          maxLength={MAX_DOCUMENT_CHARS}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
        />
      </label>
      <p className="text-xs text-slate-500">
        The agent answers from the new text as soon as it's saved. For a number the store page also
        shows, use its placeholder, so both always agree:{" "}
        {POLICY_FIELDS.map(({ key }) => `{{${key}}}`).join(", ")}.
      </p>

      {/* The layout shows errors at the top of the page, which may be scrolled out of view here. */}
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200"
        >
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isLoading || !content.trim() || content === document.content}
          className="rounded-full bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {isLoading ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          disabled={isLoading}
          onClick={stopEditing}
          className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};
