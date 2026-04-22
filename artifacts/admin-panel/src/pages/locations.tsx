import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { CrudTable } from "@/components/crud-table";
import { Modal, Field, Input, Textarea, Select, FormActions } from "@/components/modal";

type Loc = { id: number; name: string; description: string | null; buildingCode: string | null; type: string | null; floor: string | null; hours: string | null; address: string | null };
const TYPES = ["Building","Library","Lab","Cafeteria","Mosque","Sports","Admin","Clinic","Parking"].map(v => ({ value: v, label: v }));
const empty = (): Omit<Loc, "id"> => ({ name: "", description: "", buildingCode: "", type: "", floor: "", hours: "", address: "" });

export default function LocationsPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ mode: "add" | "edit"; data: Omit<Loc, "id"> & { id?: number } } | null>(null);

  const { data = [], isLoading } = useQuery<Loc[]>({ queryKey: ["admin-locations"], queryFn: () => apiGet("/admin/locations") });

  const saveMut = useMutation({
    mutationFn: (d: typeof modal) => d?.mode === "add" ? apiPost("/admin/locations", d.data) : apiPut(`/admin/locations/${d?.data.id}`, d?.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-locations"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); setModal(null); },
  });
  const delMut = useMutation({
    mutationFn: (row: Loc) => apiDelete(`/admin/locations/${row.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-locations"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); },
  });

  const upd = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setModal(m => m && ({ ...m, data: { ...m.data, [field]: e.target.value } }));

  return (
    <>
      <CrudTable
        title="Campus Locations"
        data={data}
        isLoading={isLoading}
        onAdd={() => setModal({ mode: "add", data: empty() })}
        onEdit={row => setModal({ mode: "edit", data: { ...row } })}
        onDelete={row => delMut.mutate(row)}
        addLabel="Add Location"
        searchKeys={["name", "type", "buildingCode"]}
        columns={[
          { key: "name", label: "Name", render: v => <span className="font-medium">{String(v)}</span> },
          { key: "buildingCode", label: "Code" },
          { key: "type", label: "Type", render: v => v ? <span className="px-2 py-0.5 bg-teal-100 text-teal-700 rounded text-xs">{String(v)}</span> : "—" },
          { key: "floor", label: "Floor" },
          { key: "hours", label: "Hours" },
          { key: "address", label: "Address", render: v => <span className="text-muted-foreground text-xs">{String(v ?? "—")}</span> },
        ]}
      />
      {modal && (
        <Modal title={modal.mode === "add" ? "Add Location" : "Edit Location"} onClose={() => setModal(null)} wide>
          <form onSubmit={e => { e.preventDefault(); saveMut.mutate(modal); }} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Name" required><Input required value={modal.data.name} onChange={upd("name")} /></Field>
              <Field label="Building Code"><Input value={modal.data.buildingCode ?? ""} onChange={upd("buildingCode")} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Type"><Select value={modal.data.type ?? ""} onChange={upd("type")} options={TYPES} /></Field>
              <Field label="Floor"><Input value={modal.data.floor ?? ""} onChange={upd("floor")} /></Field>
            </div>
            <Field label="Description"><Textarea rows={3} value={modal.data.description ?? ""} onChange={upd("description")} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Hours"><Input value={modal.data.hours ?? ""} onChange={upd("hours")} placeholder="e.g. 7:00 AM – 10:00 PM" /></Field>
              <Field label="Address"><Input value={modal.data.address ?? ""} onChange={upd("address")} /></Field>
            </div>
            <FormActions onCancel={() => setModal(null)} isLoading={saveMut.isPending} />
          </form>
        </Modal>
      )}
    </>
  );
}
