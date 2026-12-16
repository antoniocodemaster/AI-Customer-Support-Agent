import type { KnowledgeDocument } from "../../api/admin";
import { useAdminStore } from "../../store/adminStore";
import { useAuthStore } from "../../store/authStore";
import { formatDateTime } from "../../utils/format";
import { MarkdownMessage } from "../shared/MarkdownMessage";
import { DocumentEditor } from "./DocumentEditor";

type DocumentCardProps = { document: KnowledgeDocument };

export const DocumentCard = ({ document }: DocumentCardProps) => {
  const isAdmin = useAuthStore((s) => s.user?.role === "admin");
  const editingDocumentId = useAdminStore((s) => s.editingDocumentId);
  const startEditing = useAdminStore((s) => s.startEditing);

  return (
    <article
      aria-label={document.title}
      className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
    >
      <div className="mb-4 flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="font-semibold text-slate-900">{document.title}</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Updated {formatDateTime(document.updatedAt)} ·{" "}
            {document.chunkCount === 0
              ? "not searchable yet (run the ingest script)"
              : `${document.chunkCount} searchable ${document.chunkCount === 1 ? "chunk" : "chunks"}`}
          </p>
        </div>
        {/* Only hides the button. The server refuses the change from anyone else. */}
        {isAdmin && editingDocumentId !== document.id && (
          <button
            type="button"
            aria-label={`Edit ${document.title}`}
            disabled={editingDocumentId !== undefined}
            onClick={() => startEditing(document.id)}
            className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50"
          >
            Edit
          </button>
        )}
      </div>

      {/* Not tied to isAdmin: if the session expires mid-edit, the draft stays while they log in. */}
      {editingDocumentId === document.id ? (
        <DocumentEditor document={document} />
      ) : (
        <div className="text-sm text-slate-700 [&_h1]:mb-2 [&_h1]:font-semibold [&_h1]:text-slate-900 [&_h2]:mb-2 [&_h2]:font-semibold [&_h2]:text-slate-900">
          <MarkdownMessage content={document.content} />
        </div>
      )}
    </article>
  );
};
