import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { CrudTable } from "@/components/crud-table";
import { Modal, Field, Input, Textarea, Select, FormActions } from "@/components/modal";

type LibraryResource = {
  id: number; title: string; author: string | null; isbn: string | null;
  category: string | null; subject: string | null; description: string | null;
  location: string | null; availableCopies: number | null; totalCopies: number | null;
  publishYear: string | null; resourceType: string | null; accessUrl: string | null;
};

const TYPES = ["book","journal","ebook","thesis","magazine","report"].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }));
const CATS = ["Science","Engineering","Medicine","Arts","Business","Law","Education","Technology","General"].map(v => ({ value: v, label: v }));
const empty = (): Omit<LibraryResource, "id"> => ({ title: "", author: null, isbn: null, category: null, subject: null, description: null, location: null, availableCopies: 1, totalCopies: 1, publishYear: null, resourceType: "book", accessUrl: null });

export default function LibraryPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ mode: "add" | "edit"; data: Omit<LibraryResource, "id"> & { id?: number } } | null>(null);

  const { data = [], isLoading } = useQuery<LibraryResource[]>({
    queryKey: ["admin-library"],
    queryFn: () => apiGet("/admin/library"),
  });

  const saveMut = useMutation({
    mutationFn: (d: typeof modal) => d?.mode === "add" ? apiPost("/admin/library", d.data) : apiPut(`/admin/library/${d?.data.id}`, d?.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-library"] }); setModal(null); },
  });

  const delMut = useMutation({
    mutationFn: (row: LibraryResource) => apiDelete(`/admin/library/${row.id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-library"] }),
  });

  const set = (k: string, v: unknown) => setModal(m => m && ({ ...m, data: { ...m.data, [k]: v } }));

  return (
    <>
      <CrudTable
        title="Library Resources"
        data={data}
        isLoading={isLoading}
        onAdd={() => setModal({ mode: "add", data: empty() })}
        onEdit={row => setModal({ mode: "edit", data: { ...row } })}
        onDelete={row => delMut.mutate(row)}
        addLabel="Add Resource"
        searchKeys={["title", "author", "isbn", "subject", "category"]}
        columns={[
          { key: "title", label: "Title", render: v => <span className="font-medium">{String(v)}</span> },
          { key: "author", label: "Author", render: v => <span className="text-sm">{String(v ?? "—")}</span> },
          { key: "resourceType", label: "Type", render: v => <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded text-xs capitalize">{String(v ?? "book")}</span> },
          { key: "category", label: "Category", render: v => <span className="text-sm text-muted-foreground">{String(v ?? "—")}</span> },
          { key: "availableCopies", label: "Available", render: (v, row) => <span className={`text-sm font-medium ${Number(v) === 0 ? "text-red-600" : "text-green-700"}`}>{String(v ?? 0)}/{String((row as LibraryResource).totalCopies ?? 0)}</span> },
        ]}
      />
      {modal && (
        <Modal title={modal.mode === "add" ? "Add Library Resource" : "Edit Resource"} onClose={() => setModal(null)} wide>
          <form onSubmit={e => { e.preventDefault(); saveMut.mutate(modal); }} className="space-y-4">
            <Field label="Title" required><Input required value={modal.data.title} onChange={e => set("title", e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Author"><Input value={modal.data.author ?? ""} onChange={e => set("author", e.target.value)} /></Field>
              <Field label="ISBN"><Input value={modal.data.isbn ?? ""} onChange={e => set("isbn", e.target.value)} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Resource Type"><Select value={modal.data.resourceType ?? "book"} onChange={e => set("resourceType", e.target.value)} options={TYPES} /></Field>
              <Field label="Category"><Select value={modal.data.category ?? ""} onChange={e => set("category", e.target.value)} options={CATS} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Subject"><Input value={modal.data.subject ?? ""} onChange={e => set("subject", e.target.value)} /></Field>
              <Field label="Publish Year"><Input value={modal.data.publishYear ?? ""} onChange={e => set("publishYear", e.target.value)} placeholder="2023" /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Available Copies"><Input type="number" min={0} value={modal.data.availableCopies ?? 1} onChange={e => set("availableCopies", parseInt(e.target.value))} /></Field>
              <Field label="Total Copies"><Input type="number" min={1} value={modal.data.totalCopies ?? 1} onChange={e => set("totalCopies", parseInt(e.target.value))} /></Field>
            </div>
            <Field label="Library Location (shelf/section)"><Input value={modal.data.location ?? ""} onChange={e => set("location", e.target.value)} placeholder="e.g. B3-Shelf 5" /></Field>
            <Field label="Online Access URL"><Input type="url" value={modal.data.accessUrl ?? ""} onChange={e => set("accessUrl", e.target.value)} placeholder="https://..." /></Field>
            <Field label="Description"><Textarea rows={3} value={modal.data.description ?? ""} onChange={e => set("description", e.target.value)} /></Field>
            <FormActions onCancel={() => setModal(null)} isLoading={saveMut.isPending} />
          </form>
        </Modal>
      )}
    </>
  );
}
