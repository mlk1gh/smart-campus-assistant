import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { CrudTable } from "@/components/crud-table";
import { Modal, Field, Input, Textarea, Select, FormActions } from "@/components/modal";

type CalEvent = { id: number; title: string; description: string | null; startDate: string; endDate: string | null; category: string | null };
const CATS = ["Semester","Holiday","Exam","Registration","Graduation","Other"].map(v => ({ value: v, label: v }));
const empty = (): Omit<CalEvent, "id"> => ({ title: "", description: "", startDate: "", endDate: "", category: "" });

export default function CalendarPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ mode: "add" | "edit"; data: Omit<CalEvent, "id"> & { id?: number } } | null>(null);

  const { data = [], isLoading } = useQuery<CalEvent[]>({ queryKey: ["admin-calendar"], queryFn: () => apiGet("/admin/calendar") });

  const saveMut = useMutation({
    mutationFn: (d: typeof modal) => d?.mode === "add" ? apiPost("/admin/calendar", d.data) : apiPut(`/admin/calendar/${d?.data.id}`, d?.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-calendar"] }); setModal(null); },
  });
  const delMut = useMutation({
    mutationFn: (row: CalEvent) => apiDelete(`/admin/calendar/${row.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-calendar"] }); },
  });

  const upd = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setModal(m => m && ({ ...m, data: { ...m.data, [field]: e.target.value } }));

  return (
    <>
      <CrudTable
        title="Academic Calendar"
        data={data}
        isLoading={isLoading}
        onAdd={() => setModal({ mode: "add", data: empty() })}
        onEdit={row => setModal({ mode: "edit", data: { ...row } })}
        onDelete={row => delMut.mutate(row)}
        addLabel="Add Entry"
        searchKeys={["title", "category"]}
        columns={[
          { key: "title", label: "Title", render: v => <span className="font-medium">{String(v)}</span> },
          { key: "category", label: "Category", render: v => v ? <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded text-xs">{String(v)}</span> : "—" },
          { key: "startDate", label: "Start", render: v => v ? new Date(String(v)).toLocaleDateString() : "—" },
          { key: "endDate", label: "End", render: v => v ? new Date(String(v)).toLocaleDateString() : "—" },
          { key: "description", label: "Notes", render: v => <span className="text-muted-foreground text-xs line-clamp-1">{String(v ?? "—")}</span> },
        ]}
      />
      {modal && (
        <Modal title={modal.mode === "add" ? "Add Calendar Entry" : "Edit Calendar Entry"} onClose={() => setModal(null)}>
          <form onSubmit={e => { e.preventDefault(); saveMut.mutate(modal); }} className="space-y-4">
            <Field label="Title" required><Input required value={modal.data.title} onChange={upd("title")} /></Field>
            <Field label="Category"><Select value={modal.data.category ?? ""} onChange={upd("category")} options={CATS} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Start Date" required><Input required type="date" value={modal.data.startDate?.slice(0, 10) ?? ""} onChange={upd("startDate")} /></Field>
              <Field label="End Date"><Input type="date" value={modal.data.endDate?.slice(0, 10) ?? ""} onChange={upd("endDate")} /></Field>
            </div>
            <Field label="Description"><Textarea rows={3} value={modal.data.description ?? ""} onChange={upd("description")} /></Field>
            <FormActions onCancel={() => setModal(null)} isLoading={saveMut.isPending} />
          </form>
        </Modal>
      )}
    </>
  );
}
