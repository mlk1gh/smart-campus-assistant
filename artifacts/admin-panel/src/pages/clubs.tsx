import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { CrudTable } from "@/components/crud-table";
import { Modal, Field, Input, Textarea, Select, FormActions } from "@/components/modal";

type College = { id: number; name: string };
type Club = { id: number; name: string; description: string | null; meetingSchedule: string | null; location: string | null; presidentName: string | null; contactEmail: string | null; memberCount: number | null; isActive: boolean | null; collegeId: number };
const empty = (): Omit<Club, "id"> => ({ name: "", description: "", meetingSchedule: "", location: "", presidentName: "", contactEmail: "", memberCount: 0, isActive: true, collegeId: 1 });

export default function ClubsPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ mode: "add" | "edit"; data: Omit<Club, "id"> & { id?: number } } | null>(null);

  const { data: colleges = [] } = useQuery<College[]>({ queryKey: ["admin-colleges"], queryFn: () => apiGet("/admin/colleges") });
  const { data = [], isLoading } = useQuery<Club[]>({ queryKey: ["admin-clubs"], queryFn: () => apiGet("/admin/clubs") });

  const saveMut = useMutation({
    mutationFn: (d: typeof modal) => d?.mode === "add" ? apiPost("/admin/clubs", d.data) : apiPut(`/admin/clubs/${d?.data.id}`, d?.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-clubs"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); setModal(null); },
  });
  const delMut = useMutation({
    mutationFn: (row: Club) => apiDelete(`/admin/clubs/${row.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-clubs"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); },
  });

  const upd = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setModal(m => m && ({ ...m, data: { ...m.data, [field]: field === "memberCount" || field === "collegeId" ? Number(e.target.value) : e.target.value } }));

  const collegeOpts = colleges.map(c => ({ value: String(c.id), label: c.name }));

  return (
    <>
      <CrudTable
        title="Student Clubs"
        data={data}
        isLoading={isLoading}
        onAdd={() => setModal({ mode: "add", data: empty() })}
        onEdit={row => setModal({ mode: "edit", data: { ...row } })}
        onDelete={row => delMut.mutate(row)}
        addLabel="Add Club"
        searchKeys={["name", "location"]}
        columns={[
          { key: "name", label: "Club Name", render: v => <span className="font-medium">{String(v)}</span> },
          { key: "presidentName", label: "President" },
          { key: "memberCount", label: "Members" },
          { key: "location", label: "Location" },
          { key: "isActive", label: "Status", render: v => <span className={`px-2 py-0.5 rounded text-xs ${v ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{v ? "Active" : "Inactive"}</span> },
        ]}
      />
      {modal && (
        <Modal title={modal.mode === "add" ? "Add Club" : "Edit Club"} onClose={() => setModal(null)} wide>
          <form onSubmit={e => { e.preventDefault(); saveMut.mutate(modal); }} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Club Name" required><Input required value={modal.data.name} onChange={upd("name")} /></Field>
              <Field label="College"><Select value={String(modal.data.collegeId)} onChange={upd("collegeId")} options={collegeOpts} /></Field>
            </div>
            <Field label="Description"><Textarea rows={3} value={modal.data.description ?? ""} onChange={upd("description")} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="President Name"><Input value={modal.data.presidentName ?? ""} onChange={upd("presidentName")} /></Field>
              <Field label="Contact Email"><Input type="email" value={modal.data.contactEmail ?? ""} onChange={upd("contactEmail")} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Meeting Schedule"><Input value={modal.data.meetingSchedule ?? ""} onChange={upd("meetingSchedule")} /></Field>
              <Field label="Location"><Input value={modal.data.location ?? ""} onChange={upd("location")} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Member Count"><Input type="number" min="0" value={String(modal.data.memberCount ?? 0)} onChange={upd("memberCount")} /></Field>
              <Field label="Status">
                <select value={modal.data.isActive ? "1" : "0"} onChange={e => setModal(m => m && ({ ...m, data: { ...m.data, isActive: e.target.value === "1" } }))} className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white">
                  <option value="1">Active</option><option value="0">Inactive</option>
                </select>
              </Field>
            </div>
            <FormActions onCancel={() => setModal(null)} isLoading={saveMut.isPending} />
          </form>
        </Modal>
      )}
    </>
  );
}
