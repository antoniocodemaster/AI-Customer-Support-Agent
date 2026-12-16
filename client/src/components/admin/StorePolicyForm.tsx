import { useState, type FormEvent } from "react";
import type { StorePolicy } from "../../api/storePolicy";
import { useAdminStore } from "../../store/adminStore";
import { POLICY_FIELDS } from "../../utils/policyFields";

type StorePolicyFormProps = { policy: StorePolicy };

export const StorePolicyForm = ({ policy }: StorePolicyFormProps) => {
  // Text while typing, so a half-typed number isn't changed under the cursor.
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(POLICY_FIELDS.map(({ key }) => [key, String(policy[key])])),
  );
  const saveStorePolicy = useAdminStore((s) => s.saveStorePolicy);
  const stopEditing = useAdminStore((s) => s.stopEditing);
  const isLoading = useAdminStore((s) => s.isLoading);
  const error = useAdminStore((s) => s.error);
  const isChanged = POLICY_FIELDS.some(({ key }) => draft[key] !== String(policy[key]));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    // The server checks every value and explains what's wrong with one it refuses.
    void saveStorePolicy({
      returnWindowDays: Number(draft.returnWindowDays),
      returnShippingFee: draft.returnShippingFee,
      refundDays: draft.refundDays,
      freeShippingMinimum: draft.freeShippingMinimum,
      standardShippingFee: draft.standardShippingFee,
      standardShippingDays: draft.standardShippingDays,
      expressShippingFee: draft.expressShippingFee,
      expressShippingDays: draft.expressShippingDays,
      warrantyYears: Number(draft.warrantyYears),
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {POLICY_FIELDS.map(({ key, label }) => (
          <label key={key} className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
            <input
              required
              value={draft[key]}
              onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </label>
        ))}
      </div>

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
          disabled={isLoading || !isChanged}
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
