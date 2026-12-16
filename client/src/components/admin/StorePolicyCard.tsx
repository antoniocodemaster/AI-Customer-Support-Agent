import type { StorePolicy } from "../../api/storePolicy";
import { POLICY_EDITOR_ID, useAdminStore } from "../../store/adminStore";
import { useAuthStore } from "../../store/authStore";
import { POLICY_FIELDS } from "../../utils/policyFields";
import { StorePolicyForm } from "./StorePolicyForm";

type StorePolicyCardProps = { policy: StorePolicy };

export const StorePolicyCard = ({ policy }: StorePolicyCardProps) => {
  const isAdmin = useAuthStore((s) => s.user?.role === "admin");
  const editingId = useAdminStore((s) => s.editingId);
  const startEditing = useAdminStore((s) => s.startEditing);
  const isEditing = editingId === POLICY_EDITOR_ID;

  return (
    <article
      aria-label="Store policy values"
      className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
    >
      <div className="mb-4 flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="font-semibold text-slate-900">Store policy values</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Used by the store page and by the agent's documents. One change updates both.
          </p>
        </div>
        {/* Only hides the button. The server refuses the change from anyone else. */}
        {isAdmin && !isEditing && (
          <button
            type="button"
            aria-label="Edit store policy values"
            disabled={editingId !== undefined}
            onClick={() => startEditing(POLICY_EDITOR_ID)}
            className="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-50"
          >
            Edit
          </button>
        )}
      </div>

      {isEditing ? (
        <StorePolicyForm policy={policy} />
      ) : (
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {POLICY_FIELDS.map(({ key, label }) => (
            <div key={key}>
              <dt className="text-slate-500">{label}</dt>
              <dd className="font-medium text-slate-900">{policy[key]}</dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
};
