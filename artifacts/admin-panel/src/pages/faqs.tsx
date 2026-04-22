import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { CrudTable } from "@/components/crud-table";
import { Modal, Field, Input, Textarea, Select, FormActions } from "@/components/modal";

type Faq = { id: number; question: string; answer: string; category: string | null };
const CATS = ["Academic","Administrative","Financial","Technical","General"].map(v => ({ value: v, label: v }));
const empty = (): Omit<Faq, "id"> => ({ question: "", answer: "", category: "" });

export default function FaqsPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ mode: "add" | "edit"; data: Omit<Faq, "id"> & { id?: number } } | null>(null);

  const { data = [], isLoading } = useQuery<Faq[]>({ queryKey: ["admin-faqs"], queryFn: () => apiGet("/admin/faqs") });

  const saveMut = useMutation({
    mutationFn: (d: typeof modal) => d?.mode === "add" ? apiPost("/admin/faqs", d.data) : apiPut(`/admin/faqs/${d?.data.id}`, d?.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-faqs"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); setModal(null); },
  });

  const delMut = useMutation({
    mutationFn: (row: Faq) => apiDelete(`/admin/faqs/${row.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-faqs"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); },
  });

  return (
    <>
      <CrudTable
        title="FAQs"
        data={data}
        isLoading={isLoading}
        onAdd={() => setModal({ mode: "add", data: empty() })}
        onEdit={row => setModal({ mode: "edit", data: { ...row } })}
        onDelete={row => delMut.mutate(row)}
        addLabel="Add FAQ"
        searchKeys={["question", "category"]}
        columns={[
          { key: "question", label: "Question", render: v => <span className="font-medium line-clamp-2">{String(v)}</span> },
          { key: "category", label: "Category", render: v => v ? <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs">{String(v)}</span> : "—" },
          { key: "answer", label: "Answer", render: v => <span className="text-muted-foreground line-clamp-2">{String(v)}</span> },
        ]}
      />
      {modal && (
        <Modal title={modal.mode === "add" ? "Add FAQ" : "Edit FAQ"} onClose={() => setModal(null)} wide>
          <form onSubmit={e => { e.preventDefault(); saveMut.mutate(modal); }} className="space-y-4">
            <Field label="Question" required><Textarea required rows={2} value={modal.data.question} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, question: e.target.value } }))} /></Field>
            <Field label="Answer" required><Textarea required rows={5} value={modal.data.answer} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, answer: e.target.value } }))} /></Field>
            <Field label="Category"><Select value={modal.data.category ?? ""} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, category: e.target.value } }))} options={CATS} /></Field>
            <FormActions onCancel={() => setModal(null)} isLoading={saveMut.isPending} />
          </form>
        </Modal>
      )}
    </>
  );
}
