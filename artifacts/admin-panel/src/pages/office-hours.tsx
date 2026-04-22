import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { CrudTable } from "@/components/crud-table";
import { Modal, Field, Input, Textarea, Select, FormActions } from "@/components/modal";

type OfficeHour = {
  id: number; facultyId: number | null; facultyName: string; department: string | null;
  office: string | null; dayOfWeek: string; startTime: string; endTime: string;
  notes: string | null; isActive: boolean | null;
};

const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map(d => ({ value: d, label: d }));
const empty = (): Omit<OfficeHour, "id"> => ({ facultyId: null, facultyName: "", department: null, office: null, dayOfWeek: "Sunday", startTime: "09:00", endTime: "11:00", notes: null, isActive: true });

export default function OfficeHoursPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ mode: "add" | "edit"; data: Omit<OfficeHour, "id"> & { id?: number } } | null>(null);

  const { data = [], isLoading } = useQuery<OfficeHour[]>({
    queryKey: ["admin-office-hours"],
    queryFn: () => apiGet("/admin/office-hours"),
  });

  const saveMut = useMutation({
    mutationFn: (d: typeof modal) => d?.mode === "add" ? apiPost("/admin/office-hours", d.data) : apiPut(`/admin/office-hours/${d?.data.id}`, d?.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-office-hours"] }); setModal(null); },
  });

  const delMut = useMutation({
    mutationFn: (row: OfficeHour) => apiDelete(`/admin/office-hours/${row.id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-office-hours"] }),
  });

  const set = (k: string, v: unknown) => setModal(m => m && ({ ...m, data: { ...m.data, [k]: v } }));

  return (
    <>
      <CrudTable
        title="Faculty Office Hours"
        data={data}
        isLoading={isLoading}
        onAdd={() => setModal({ mode: "add", data: empty() })}
        onEdit={row => setModal({ mode: "edit", data: { ...row } })}
        onDelete={row => delMut.mutate(row)}
        addLabel="Add Office Hours"
        searchKeys={["facultyName", "department", "dayOfWeek"]}
        columns={[
          { key: "facultyName", label: "Faculty", render: v => <span className="font-medium">{String(v)}</span> },
          { key: "department", label: "Department", render: v => <span className="text-sm text-muted-foreground">{String(v ?? "—")}</span> },
          { key: "dayOfWeek", label: "Day", render: v => <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded text-xs">{String(v)}</span> },
          { key: "startTime", label: "Time", render: (v, row) => <span className="text-sm font-mono">{String(v)} – {String((row as OfficeHour).endTime)}</span> },
          { key: "office", label: "Office", render: v => <span className="text-sm">{String(v ?? "—")}</span> },
          { key: "isActive", label: "Status", render: v => <span className={`px-2 py-0.5 rounded text-xs ${v ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>{v ? "Active" : "Inactive"}</span> },
        ]}
      />
      {modal && (
        <Modal title={modal.mode === "add" ? "Add Office Hours" : "Edit Office Hours"} onClose={() => setModal(null)} wide>
          <form onSubmit={e => { e.preventDefault(); saveMut.mutate(modal); }} className="space-y-4">
            <Field label="Faculty Name" required><Input required value={modal.data.facultyName} onChange={e => set("facultyName", e.target.value)} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Department"><Input value={modal.data.department ?? ""} onChange={e => set("department", e.target.value)} /></Field>
              <Field label="Office / Room"><Input value={modal.data.office ?? ""} onChange={e => set("office", e.target.value)} placeholder="e.g. A2-104" /></Field>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="Day of Week" required><Select value={modal.data.dayOfWeek} onChange={e => set("dayOfWeek", e.target.value)} options={DAYS} /></Field>
              <Field label="Start Time" required><Input required type="time" value={modal.data.startTime} onChange={e => set("startTime", e.target.value)} /></Field>
              <Field label="End Time" required><Input required type="time" value={modal.data.endTime} onChange={e => set("endTime", e.target.value)} /></Field>
            </div>
            <Field label="Notes"><Textarea rows={2} value={modal.data.notes ?? ""} onChange={e => set("notes", e.target.value)} placeholder="Any special notes..." /></Field>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="active" checked={!!modal.data.isActive} onChange={e => set("isActive", e.target.checked)} className="rounded" />
              <label htmlFor="active" className="text-sm font-medium">Active (visible to students)</label>
            </div>
            <FormActions onCancel={() => setModal(null)} isLoading={saveMut.isPending} />
          </form>
        </Modal>
      )}
    </>
  );
}
