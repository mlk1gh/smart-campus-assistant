import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, apiDelete, apiPatch } from "@/lib/api";
import { CrudTable } from "@/components/crud-table";
import { Modal, Field, Input, Select, FormActions } from "@/components/modal";

type StudentAccount = {
  id: number; studentId: string; name: string; email: string;
  isActive: boolean | null; createdAt: string | null;
};

type StudentProfile = {
  id: number; studentId: string; fullName: string; email: string | null;
  major: string | null; college: string | null; level: string | null;
  gpa: string | null; totalCredits: number | null; status: string | null;
  advisorName: string | null; phone: string | null;
};

const LEVELS = ["1","2","3","4","5","6","7","8","Graduate"].map(v => ({ value: v, label: `Level ${v}` }));
const STATUSES = ["active","inactive","suspended","graduated"].map(v => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }));
const emptyProfile = (): Omit<StudentProfile, "id"> => ({ studentId: "", fullName: "", email: null, major: null, college: null, level: "1", gpa: null, totalCredits: 0, status: "active", advisorName: null, phone: null });

type Tab = "accounts" | "profiles";

export default function StudentsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("accounts");
  const [modal, setModal] = useState<{ mode: "add" | "edit"; data: Omit<StudentProfile, "id"> & { id?: number } } | null>(null);
  const [viewStudent, setViewStudent] = useState<StudentProfile | null>(null);

  const { data: accounts = [], isLoading: accountsLoading } = useQuery<StudentAccount[]>({
    queryKey: ["admin-student-accounts"],
    queryFn: () => apiGet("/admin/student-accounts"),
  });

  const { data: profiles = [], isLoading: profilesLoading } = useQuery<StudentProfile[]>({
    queryKey: ["admin-students"],
    queryFn: () => apiGet("/admin/students"),
  });

  const toggleMut = useMutation({
    mutationFn: (studentId: string) => apiPatch(`/admin/student-accounts/${studentId}/toggle`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-student-accounts"] }),
  });

  const deleteAccountMut = useMutation({
    mutationFn: (studentId: string) => apiDelete(`/admin/student-accounts/${studentId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-student-accounts"] }),
  });

  const saveMut = useMutation({
    mutationFn: (d: typeof modal) => d?.mode === "add" ? apiPost("/admin/students", d.data) : apiPut(`/admin/students/${(d?.data as StudentProfile).studentId}`, d?.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-students"] }); setModal(null); },
  });

  const delProfileMut = useMutation({
    mutationFn: (row: StudentProfile) => apiDelete(`/admin/students/${row.studentId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-students"] }),
  });

  const set = (k: string, v: unknown) => setModal(m => m && ({ ...m, data: { ...m.data, [k]: v } }));

  return (
    <>
      <div className="mb-4">
        <h1 className="text-xl font-bold mb-4">Student Management</h1>
        <div className="flex gap-2 border-b border-border">
          <button
            onClick={() => setTab("accounts")}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === "accounts" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            Registered Accounts
            <span className="ml-2 px-1.5 py-0.5 rounded-full bg-muted text-xs">{accounts.length}</span>
          </button>
          <button
            onClick={() => setTab("profiles")}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === "profiles" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            Academic Profiles
            <span className="ml-2 px-1.5 py-0.5 rounded-full bg-muted text-xs">{profiles.length}</span>
          </button>
        </div>
      </div>

      {tab === "accounts" && (
        <CrudTable
          title=""
          data={accounts}
          isLoading={accountsLoading}
          hideAdd
          onDelete={row => deleteAccountMut.mutate((row as StudentAccount).studentId)}
          searchKeys={["studentId", "name", "email"]}
          columns={[
            { key: "studentId", label: "Student ID", render: v => <span className="font-mono text-sm font-medium">{String(v)}</span> },
            { key: "name", label: "Full Name", render: v => <span className="font-medium">{String(v)}</span> },
            { key: "email", label: "Email", render: v => <span className="text-sm text-muted-foreground">{String(v)}</span> },
            {
              key: "isActive", label: "Status", render: (v, row) => (
                <button
                  onClick={() => toggleMut.mutate((row as StudentAccount).studentId)}
                  className={`px-2 py-0.5 rounded text-xs font-medium cursor-pointer transition-colors ${v ? "bg-green-100 text-green-700 hover:bg-green-200" : "bg-red-100 text-red-700 hover:bg-red-200"}`}
                >
                  {v ? "Active" : "Suspended"}
                </button>
              )
            },
            { key: "createdAt", label: "Registered", render: v => <span className="text-xs text-muted-foreground">{v ? new Date(String(v)).toLocaleDateString("en-SA") : "—"}</span> },
          ]}
        />
      )}

      {tab === "profiles" && (
        <CrudTable
          title=""
          data={profiles}
          isLoading={profilesLoading}
          onAdd={() => setModal({ mode: "add", data: emptyProfile() })}
          onEdit={row => setModal({ mode: "edit", data: { ...row as StudentProfile } })}
          onDelete={row => delProfileMut.mutate(row as StudentProfile)}
          onView={row => setViewStudent(row as StudentProfile)}
          addLabel="Add Profile"
          searchKeys={["studentId", "fullName", "major", "college"]}
          columns={[
            { key: "studentId", label: "Student ID", render: v => <span className="font-mono text-sm font-medium">{String(v)}</span> },
            { key: "fullName", label: "Full Name", render: v => <span className="font-medium">{String(v)}</span> },
            { key: "major", label: "Major", render: v => <span className="text-sm text-muted-foreground">{String(v ?? "—")}</span> },
            { key: "level", label: "Level", render: v => v ? <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">Level {String(v)}</span> : "—" },
            { key: "gpa", label: "GPA", render: v => <span className={`text-sm font-medium ${Number(v) >= 3.5 ? "text-green-700" : Number(v) >= 2.5 ? "text-yellow-700" : "text-red-600"}`}>{String(v ?? "N/A")}</span> },
            { key: "status", label: "Status", render: v => <span className={`px-2 py-0.5 rounded text-xs capitalize ${v === "active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>{String(v ?? "active")}</span> },
          ]}
        />
      )}

      {modal && (
        <Modal title={modal.mode === "add" ? "Add Student Profile" : "Edit Student Profile"} onClose={() => setModal(null)} wide>
          <form onSubmit={e => { e.preventDefault(); saveMut.mutate(modal); }} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Student ID" required><Input required value={modal.data.studentId} onChange={e => set("studentId", e.target.value)} placeholder="e.g. S2021001234" disabled={modal.mode === "edit"} /></Field>
              <Field label="Full Name" required><Input required value={modal.data.fullName} onChange={e => set("fullName", e.target.value)} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Email"><Input type="email" value={modal.data.email ?? ""} onChange={e => set("email", e.target.value)} /></Field>
              <Field label="Phone"><Input value={modal.data.phone ?? ""} onChange={e => set("phone", e.target.value)} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="College"><Input value={modal.data.college ?? ""} onChange={e => set("college", e.target.value)} placeholder="e.g. College of Engineering" /></Field>
              <Field label="Major"><Input value={modal.data.major ?? ""} onChange={e => set("major", e.target.value)} placeholder="e.g. Computer Science" /></Field>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="Level"><Select value={modal.data.level ?? "1"} onChange={e => set("level", e.target.value)} options={LEVELS} /></Field>
              <Field label="GPA"><Input value={modal.data.gpa ?? ""} onChange={e => set("gpa", e.target.value)} placeholder="e.g. 3.75" /></Field>
              <Field label="Total Credits"><Input type="number" min={0} value={modal.data.totalCredits ?? 0} onChange={e => set("totalCredits", parseInt(e.target.value))} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Advisor"><Input value={modal.data.advisorName ?? ""} onChange={e => set("advisorName", e.target.value)} /></Field>
              <Field label="Status"><Select value={modal.data.status ?? "active"} onChange={e => set("status", e.target.value)} options={STATUSES} /></Field>
            </div>
            <FormActions onCancel={() => setModal(null)} isLoading={saveMut.isPending} />
          </form>
        </Modal>
      )}

      {viewStudent && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="font-semibold">Student: {viewStudent.studentId}</h2>
              <button onClick={() => setViewStudent(null)} className="text-muted-foreground hover:text-foreground text-xl">×</button>
            </div>
            <div className="px-6 py-4 space-y-3">
              {([
                ["Full Name", viewStudent.fullName], ["Email", viewStudent.email], ["Phone", viewStudent.phone],
                ["College", viewStudent.college], ["Major", viewStudent.major], ["Level", viewStudent.level ? `Level ${viewStudent.level}` : null],
                ["GPA", viewStudent.gpa], ["Total Credits", viewStudent.totalCredits], ["Status", viewStudent.status], ["Advisor", viewStudent.advisorName],
              ] as [string, unknown][]).filter(([, v]) => v !== null && v !== undefined).map(([label, value]) => (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium">{String(value)}</span>
                </div>
              ))}
            </div>
            <div className="px-6 py-4 border-t border-border flex justify-end">
              <button onClick={() => setViewStudent(null)} className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted">Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
