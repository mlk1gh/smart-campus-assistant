import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { CrudTable } from "@/components/crud-table";
import { Modal, Field, Input, Textarea, Select, FormActions } from "@/components/modal";

type Announcement = {
  id: number; title: string; content: string; category: string | null;
  targetAudience: string | null; isPublished: boolean; expiresAt: string | null;
};

const CATS = ["General","Academic","Event","Financial","Urgent","Holiday"].map(v => ({ value: v, label: v }));
const AUDIENCES = ["all","students","faculty"].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }));
const empty = (): Omit<Announcement, "id"> => ({ title: "", content: "", category: "General", targetAudience: "all", isPublished: true, expiresAt: null });

export default function AnnouncementsPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ mode: "add" | "edit"; data: Omit<Announcement, "id"> & { id?: number } } | null>(null);

  const { data = [], isLoading } = useQuery<Announcement[]>({
    queryKey: ["admin-announcements"],
    queryFn: () => apiGet("/admin/announcements"),
  });

  const saveMut = useMutation({
    mutationFn: (d: typeof modal) => d?.mode === "add" ? apiPost("/admin/announcements", d.data) : apiPut(`/admin/announcements/${d?.data.id}`, d?.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-announcements"] }); setModal(null); },
  });

  const delMut = useMutation({
    mutationFn: (row: Announcement) => apiDelete(`/admin/announcements/${row.id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-announcements"] }),
  });

  return (
    <>
      <CrudTable
        title="Announcements"
        data={data}
        isLoading={isLoading}
        onAdd={() => setModal({ mode: "add", data: empty() })}
        onEdit={row => setModal({ mode: "edit", data: { ...row } })}
        onDelete={row => delMut.mutate(row)}
        addLabel="New Announcement"
        searchKeys={["title", "category", "targetAudience"]}
        columns={[
          { key: "title", label: "Title", render: v => <span className="font-medium">{String(v)}</span> },
          { key: "category", label: "Category", render: v => v ? <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">{String(v)}</span> : "—" },
          { key: "targetAudience", label: "Audience", render: v => <span className="capitalize text-sm">{String(v ?? "all")}</span> },
          { key: "isPublished", label: "Status", render: v => <span className={`px-2 py-0.5 rounded text-xs ${v ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>{v ? "Published" : "Draft"}</span> },
          { key: "content", label: "Content", render: v => <span className="text-muted-foreground line-clamp-2 text-sm">{String(v)}</span> },
        ]}
      />
      {modal && (
        <Modal title={modal.mode === "add" ? "New Announcement" : "Edit Announcement"} onClose={() => setModal(null)} wide>
          <form onSubmit={e => { e.preventDefault(); saveMut.mutate(modal); }} className="space-y-4">
            <Field label="Title" required><Input required value={modal.data.title} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, title: e.target.value } }))} /></Field>
            <Field label="Content" required><Textarea required rows={5} value={modal.data.content} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, content: e.target.value } }))} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Category"><Select value={modal.data.category ?? ""} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, category: e.target.value } }))} options={CATS} /></Field>
              <Field label="Audience"><Select value={modal.data.targetAudience ?? "all"} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, targetAudience: e.target.value } }))} options={AUDIENCES} /></Field>
            </div>
            <Field label="Expires At (optional)"><Input type="datetime-local" value={modal.data.expiresAt ? modal.data.expiresAt.slice(0, 16) : ""} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, expiresAt: e.target.value || null } }))} /></Field>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="published" checked={!!modal.data.isPublished} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, isPublished: e.target.checked } }))} className="rounded" />
              <label htmlFor="published" className="text-sm font-medium">Published (visible to students)</label>
            </div>
            <FormActions onCancel={() => setModal(null)} isLoading={saveMut.isPending} />
          </form>
        </Modal>
      )}
    </>
  );
}
