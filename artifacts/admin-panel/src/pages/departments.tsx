import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { CrudTable } from "@/components/crud-table";
import { Modal, Field, Input, Textarea, FormActions } from "@/components/modal";

type Dept = { id: number; name: string; description: string | null; contactEmail: string | null; contactPhone: string | null; location: string | null; officeHours: string | null; website: string | null; category: string | null };
const empty = (): Omit<Dept, "id"> => ({ name: "", description: "", contactEmail: "", contactPhone: "", location: "", officeHours: "", website: "", category: "" });

export default function DepartmentsPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ mode: "add" | "edit"; data: Omit<Dept, "id"> & { id?: number } } | null>(null);

  const { data = [], isLoading } = useQuery<Dept[]>({ queryKey: ["admin-departments"], queryFn: () => apiGet("/admin/departments") });

  const saveMut = useMutation({
    mutationFn: (d: typeof modal) => d?.mode === "add" ? apiPost("/admin/departments", d.data) : apiPut(`/admin/departments/${d?.data.id}`, d?.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-departments"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); setModal(null); },
  });
  const delMut = useMutation({
    mutationFn: (row: Dept) => apiDelete(`/admin/departments/${row.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-departments"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); },
  });

  const upd = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setModal(m => m && ({ ...m, data: { ...m.data, [field]: e.target.value } }));

  return (
    <>
      <CrudTable
        title="Departments"
        data={data}
        isLoading={isLoading}
        onAdd={() => setModal({ mode: "add", data: empty() })}
        onEdit={row => setModal({ mode: "edit", data: { ...row } })}
        onDelete={row => delMut.mutate(row)}
        addLabel="Add Department"
        searchKeys={["name", "category", "location"]}
        columns={[
          { key: "name", label: "Name", render: v => <span className="font-medium">{String(v)}</span> },
          { key: "category", label: "Category" },
          { key: "location", label: "Location" },
          { key: "contactEmail", label: "Email", render: v => v ? <a href={`mailto:${v}`} className="text-primary hover:underline text-xs">{String(v)}</a> : "—" },
          { key: "contactPhone", label: "Phone" },
          { key: "officeHours", label: "Hours" },
        ]}
      />
      {modal && (
        <Modal title={modal.mode === "add" ? "Add Department" : "Edit Department"} onClose={() => setModal(null)} wide>
          <form onSubmit={e => { e.preventDefault(); saveMut.mutate(modal); }} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Name" required><Input required value={modal.data.name} onChange={upd("name")} /></Field>
              <Field label="Category"><Input value={modal.data.category ?? ""} onChange={upd("category")} /></Field>
            </div>
            <Field label="Description"><Textarea rows={3} value={modal.data.description ?? ""} onChange={upd("description")} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Email"><Input type="email" value={modal.data.contactEmail ?? ""} onChange={upd("contactEmail")} /></Field>
              <Field label="Phone"><Input value={modal.data.contactPhone ?? ""} onChange={upd("contactPhone")} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Location"><Input value={modal.data.location ?? ""} onChange={upd("location")} /></Field>
              <Field label="Office Hours"><Input value={modal.data.officeHours ?? ""} onChange={upd("officeHours")} /></Field>
            </div>
            <Field label="Website"><Input type="url" value={modal.data.website ?? ""} onChange={upd("website")} /></Field>
            <FormActions onCancel={() => setModal(null)} isLoading={saveMut.isPending} />
          </form>
        </Modal>
      )}
    </>
  );
}
