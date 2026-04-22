import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { CrudTable } from "@/components/crud-table";
import { Modal, Field, Input, Textarea, Select, FormActions } from "@/components/modal";

type Event = { id: number; title: string; description: string | null; location: string | null; eventDate: string | null; category: string | null };
const CATS = ["Academic","Career","Social","Ceremony"].map(v => ({ value: v, label: v }));
const empty = (): Omit<Event, "id"> => ({ title: "", description: "", location: "", eventDate: "", category: "" });

export default function EventsPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ mode: "add" | "edit"; data: Omit<Event, "id"> & { id?: number } } | null>(null);

  const { data = [], isLoading } = useQuery<Event[]>({ queryKey: ["admin-events"], queryFn: () => apiGet("/admin/events") });

  const saveMut = useMutation({
    mutationFn: async (d: typeof modal) => {
      if (!d) return;
      if (d.mode === "add") return apiPost("/admin/events", d.data);
      return apiPut(`/admin/events/${d.data.id}`, d.data);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-events"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); setModal(null); },
  });

  const delMut = useMutation({
    mutationFn: (row: Event) => apiDelete(`/admin/events/${row.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-events"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); },
  });

  return (
    <>
      <CrudTable
        title="Events"
        data={data}
        isLoading={isLoading}
        onAdd={() => setModal({ mode: "add", data: empty() })}
        onEdit={row => setModal({ mode: "edit", data: { ...row } })}
        onDelete={row => delMut.mutate(row)}
        addLabel="Add Event"
        searchKeys={["title", "category", "location"]}
        columns={[
          { key: "title", label: "Title", render: v => <span className="font-medium">{String(v)}</span> },
          { key: "category", label: "Category", render: v => v ? <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">{String(v)}</span> : "—" },
          { key: "eventDate", label: "Date", render: v => v ? new Date(String(v)).toLocaleDateString() : "TBD" },
          { key: "location", label: "Location" },
        ]}
      />
      {modal && (
        <Modal title={modal.mode === "add" ? "Add Event" : "Edit Event"} onClose={() => setModal(null)} wide>
          <form onSubmit={e => { e.preventDefault(); saveMut.mutate(modal); }} className="space-y-4">
            <Field label="Title" required><Input required value={modal.data.title} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, title: e.target.value } }))} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Category"><Select value={modal.data.category ?? ""} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, category: e.target.value } }))} options={CATS} /></Field>
              <Field label="Date"><Input type="datetime-local" value={modal.data.eventDate?.slice(0, 16) ?? ""} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, eventDate: e.target.value } }))} /></Field>
            </div>
            <Field label="Location"><Input value={modal.data.location ?? ""} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, location: e.target.value } }))} /></Field>
            <Field label="Description"><Textarea rows={4} value={modal.data.description ?? ""} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, description: e.target.value } }))} /></Field>
            <FormActions onCancel={() => setModal(null)} isLoading={saveMut.isPending} />
          </form>
        </Modal>
      )}
    </>
  );
}
