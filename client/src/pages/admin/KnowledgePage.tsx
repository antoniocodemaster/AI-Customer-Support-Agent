import { useEffect } from "react";
import { AdminPageHeader } from "../../components/admin/AdminPageHeader";
import { DocumentCard } from "../../components/admin/DocumentCard";
import { StorePolicyCard } from "../../components/admin/StorePolicyCard";
import { useAdminStore } from "../../store/adminStore";

export const KnowledgePage = () => {
  const documents = useAdminStore((s) => s.documents);
  const storePolicy = useAdminStore((s) => s.storePolicy);
  const isLoading = useAdminStore((s) => s.isLoading);
  const loadKnowledge = useAdminStore((s) => s.loadKnowledge);

  useEffect(() => {
    void loadKnowledge();
  }, [loadKnowledge]);

  return (
    <section className="max-w-3xl">
      <AdminPageHeader
        title="Knowledge"
        description="The documents the agent searches to answer policy questions. Anyone can read them; only admin accounts can edit. Saving one splits it into chunks and embeds them again."
      />
      <div className="space-y-4">
        {storePolicy && <StorePolicyCard policy={storePolicy} />}
        {documents.map((d) => (
          <DocumentCard key={d.id} document={d} />
        ))}
        {documents.length === 0 && !isLoading && (
          <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-slate-500 shadow-sm ring-1 ring-slate-200">
            No documents. Run the seed script to add the starter ones.
          </p>
        )}
      </div>
    </section>
  );
};
