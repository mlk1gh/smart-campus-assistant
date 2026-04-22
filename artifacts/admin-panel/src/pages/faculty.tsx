import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { CrudTable } from "@/components/crud-table";
import { Modal, Field, Input, Textarea, FormActions } from "@/components/modal";

type Faculty = { id: number; name: string; nameAr: string | null; title: string | null; department: string | null; college: string | null; email: string | null; phoneExtension: string | null; office: string | null; specialization: string | null };
const empty = (): Omit<Faculty, "id"> => ({ name: "", nameAr: "", title: "", department: "", college: "", email: "", phoneExtension: "", office: "", specialization: null });

export default function FacultyPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ mode: "add" | "edit"; data: Omit<Faculty, "id"> & { id?: number } } | null>(null);

  const { data = [], isLoading } = useQuery<Faculty[]>({ queryKey: ["admin-faculty"], queryFn: () => apiGet("/admin/faculty") });

  const saveMut = useMutation({
    mutationFn: (d: typeof modal) => d?.mode === "add" ? apiPost("/admin/faculty", d.data) : apiPut(`/admin/faculty/${d?.data.id}`, d?.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-faculty"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); setModal(null); },
  });

  const delMut = useMutation({
    mutationFn: (row: Faculty) => apiDelete(`/admin/faculty/${row.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-faculty"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); },
  });

  const upd = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setModal(m => m && ({ ...m, data: { ...m.data, [field]: e.target.value } }));

  return (
    <>
      <CrudTable
        title="Faculty Members"
        data={data}
        isLoading={isLoading}
        onAdd={() => setModal({ mode: "add", data: empty() })}
        onEdit={row => setModal({ mode: "edit", data: { ...row } })}
        onDelete={row => delMut.mutate(row)}
        addLabel="Add Member"
        searchKeys={["name", "department", "college"]}
        columns={[
          { key: "name", label: "Name", render: v => <span className="font-medium">{String(v)}</span> },
          { key: "title", label: "Title" },
          { key: "department", label: "Department" },
          { key: "college", label: "College" },
          { key: "email", label: "Email", render: v => v ? <a href={`mailto:${v}`} className="text-primary hover:underline text-xs">{String(v)}</a> : "—" },
          { key: "office", label: "Office" },
        ]}
      />
      {modal && (
        <Modal title={modal.mode === "add" ? "Add Faculty Member" : "Edit Faculty Member"} onClose={() => setModal(null)} wide>
          <form onSubmit={e => { e.preventDefault(); saveMut.mutate(modal); }} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Full Name (EN)" required><Input required value={modal.data.name} onChange={upd("name")} /></Field>
              <Field label="Full Name (AR)"><Input value={modal.data.nameAr ?? ""} onChange={upd("nameAr")} dir="rtl" /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Title"><Input value={modal.data.title ?? ""} onChange={upd("title")} placeholder="e.g. Assistant Professor" /></Field>
              <Field label="Office"><Input value={modal.data.office ?? ""} onChange={upd("office")} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Department"><Input value={modal.data.department ?? ""} onChange={upd("department")} /></Field>
              <Field label="College"><Input value={modal.data.college ?? ""} onChange={upd("college")} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Email"><Input type="email" value={modal.data.email ?? ""} onChange={upd("email")} /></Field>
              <Field label="Phone Extension"><Input value={modal.data.phoneExtension ?? ""} onChange={upd("phoneExtension")} /></Field>
            </div>
            <Field label="Specialization"><Textarea rows={2} value={modal.data.specialization ?? ""} onChange={upd("specialization")} /></Field>
            <FormActions onCancel={() => setModal(null)} isLoading={saveMut.isPending} />
          </form>
        </Modal>
      )}
    </>
  );
}
