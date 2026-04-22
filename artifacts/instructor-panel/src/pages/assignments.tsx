/**
 * Instructor Assignments Page
 * ---------------------------
 * Lets an instructor:
 *   - Create new assignments (course code, title, description, due date, total marks).
 *   - Manage an assignment in a 3-tab dialog:
 *       Settings    – edit/publish the assignment.
 *       Assign      – pick which students it applies to (via /assignment-targets).
 *       Submissions – view each student's submission inline (text + downloadable file)
 *                     and grade them (score + feedback) without leaving the page.
 *
 * The Submissions tab is built around the `SubmissionRow` component which is
 * collapsible: a row shows the student's name, status badge, and a quick
 * file-download chip; expanding it reveals the full text, a large download
 * button and the inline grading form.
 */
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Pencil, Trash2, Users, FileText, Send, Download, ChevronDown, ChevronUp, Paperclip } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Assignment {
  id: number; courseCode: string; courseName: string | null; title: string;
  description: string | null; dueDate: string | null; totalMarks: number | null; isPublished: boolean | null;
}
interface Target {
  id: number; studentId: string; studentName: string | null;
  status: string | null; score: number | null; feedback: string | null;
  submissionText: string | null; submittedAt: string | null;
  submissionFileName: string | null; submissionFileType: string | null; submissionFileData: string | null;
}
interface AssignmentDetail extends Assignment { targets: Target[] }
interface Student { studentId: string; name: string | null; email: string; college: string | null }

export default function AssignmentsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const { data: items = [] } = useQuery({ queryKey: ["assignments"], queryFn: () => api<Assignment[]>("/instructor/assignments") });

  const del = useMutation({
    mutationFn: (id: number) => api(`/instructor/assignments/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["assignments"] }); toast({ title: "Deleted" }); },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Assignments</h1>
          <p className="text-slate-500 mt-1">Create coursework, assign to students, and grade submissions.</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4 mr-2" /> New Assignment
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((a) => (
          <Card key={a.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base">{a.title}</CardTitle>
                {a.isPublished ? <Badge className="bg-emerald-600">Published</Badge> : <Badge variant="secondary">Draft</Badge>}
              </div>
              <div className="text-xs text-slate-500">{a.courseCode} {a.courseName ? `· ${a.courseName}` : ""}</div>
            </CardHeader>
            <CardContent className="space-y-2">
              {a.description && <p className="text-sm text-slate-600 line-clamp-2">{a.description}</p>}
              <div className="text-xs text-slate-500">
                Due: {a.dueDate ? new Date(a.dueDate).toLocaleString() : "—"} · {a.totalMarks} pts
              </div>
              <div className="flex gap-2 pt-2">
                <Button size="sm" variant="outline" onClick={() => setEditingId(a.id)}><Pencil className="w-3.5 h-3.5 mr-1" /> Manage</Button>
                <Button size="sm" variant="outline" onClick={() => { if (confirm("Delete?")) del.mutate(a.id); }}><Trash2 className="w-3.5 h-3.5" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {items.length === 0 && <div className="col-span-full text-center text-slate-500 py-12">No assignments yet — create one above.</div>}
      </div>

      <CreateDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={(id) => { setCreateOpen(false); setEditingId(id); }} />
      {editingId !== null && <ManageDialog id={editingId} onClose={() => setEditingId(null)} />}
    </div>
  );
}

function CreateDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (v: boolean) => void; onCreated: (id: number) => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [form, setForm] = useState({ courseCode: "", courseName: "", title: "", description: "", dueDate: "", totalMarks: 100 });
  const create = useMutation({
    mutationFn: () => api<Assignment>("/instructor/assignments", { method: "POST", body: form }),
    onSuccess: (a) => {
      qc.invalidateQueries({ queryKey: ["assignments"] });
      toast({ title: "Assignment created" });
      setForm({ courseCode: "", courseName: "", title: "", description: "", dueDate: "", totalMarks: 100 });
      onCreated(a.id);
    },
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Create new assignment</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Course code *</Label><Input value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} /></div>
            <div><Label>Course name</Label><Input value={form.courseName} onChange={(e) => setForm({ ...form, courseName: e.target.value })} /></div>
          </div>
          <div><Label>Title *</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Due date</Label><Input type="datetime-local" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
            <div><Label>Total marks</Label><Input type="number" value={form.totalMarks} onChange={(e) => setForm({ ...form, totalMarks: Number(e.target.value) })} /></div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => create.mutate()} disabled={!form.courseCode || !form.title || create.isPending} className="bg-emerald-600 hover:bg-emerald-700">{create.isPending ? "Creating..." : "Create & manage"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ManageDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["assignment", id], queryFn: () => api<AssignmentDetail>(`/instructor/assignments/${id}`) });
  if (!data) return null;
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{data.title}</DialogTitle><p className="text-sm text-slate-500">{data.courseCode}</p></DialogHeader>
        <Tabs defaultValue="settings">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="settings"><FileText className="w-4 h-4 mr-1" /> Settings</TabsTrigger>
            <TabsTrigger value="students"><Users className="w-4 h-4 mr-1" /> Assign</TabsTrigger>
            <TabsTrigger value="submissions"><Send className="w-4 h-4 mr-1" /> Submissions</TabsTrigger>
          </TabsList>
          <TabsContent value="settings"><Settings a={data} onSaved={() => qc.invalidateQueries({ queryKey: ["assignment", id] })} /></TabsContent>
          <TabsContent value="students"><AssignTab id={id} initial={data.targets.map((t) => t.studentId)} /></TabsContent>
          <TabsContent value="submissions"><SubmissionsTab id={id} targets={data.targets} totalMarks={data.totalMarks ?? 100} /></TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function Settings({ a, onSaved }: { a: AssignmentDetail; onSaved: () => void }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    title: a.title, description: a.description || "",
    courseCode: a.courseCode, courseName: a.courseName || "",
    dueDate: a.dueDate ? a.dueDate.slice(0, 16) : "",
    totalMarks: a.totalMarks || 100,
    isPublished: !!a.isPublished,
  });
  const save = useMutation({
    mutationFn: () => api(`/instructor/assignments/${a.id}`, { method: "PUT", body: form }),
    onSuccess: () => { toast({ title: "Saved" }); onSaved(); qc.invalidateQueries({ queryKey: ["assignments"] }); },
  });
  return (
    <div className="space-y-3 pt-2">
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Course code</Label><Input value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} /></div>
        <div><Label>Course name</Label><Input value={form.courseName} onChange={(e) => setForm({ ...form, courseName: e.target.value })} /></div>
      </div>
      <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
      <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Due date</Label><Input type="datetime-local" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></div>
        <div><Label>Total marks</Label><Input type="number" value={form.totalMarks} onChange={(e) => setForm({ ...form, totalMarks: Number(e.target.value) })} /></div>
      </div>
      <label className="flex items-center gap-2 text-sm"><Checkbox checked={form.isPublished} onCheckedChange={(v) => setForm({ ...form, isPublished: !!v })} /> Published</label>
      <Button onClick={() => save.mutate()} disabled={save.isPending} className="bg-emerald-600 hover:bg-emerald-700">{save.isPending ? "Saving..." : "Save"}</Button>
    </div>
  );
}

function AssignTab({ id, initial }: { id: number; initial: string[] }) {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: students = [] } = useQuery({ queryKey: ["students"], queryFn: () => api<Student[]>("/instructor/students") });
  const [selected, setSelected] = useState<Set<string>>(new Set(initial));
  const [search, setSearch] = useState("");
  const save = useMutation({
    mutationFn: () => api(`/instructor/assignments/${id}/targets`, { method: "PUT", body: { studentIds: Array.from(selected) } }),
    onSuccess: () => { toast({ title: `Assigned to ${selected.size} student(s)` }); qc.invalidateQueries({ queryKey: ["assignment", id] }); },
  });
  const filtered = students.filter((s) => {
    const t = search.toLowerCase();
    return !t || s.studentId.toLowerCase().includes(t) || (s.name || "").toLowerCase().includes(t) || s.email.toLowerCase().includes(t);
  });
  function toggle(sid: string) { const n = new Set(selected); n.has(sid) ? n.delete(sid) : n.add(sid); setSelected(n); }
  return (
    <div className="space-y-3 pt-2">
      <div className="flex gap-2">
        <Input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button variant="outline" onClick={() => setSelected(new Set(filtered.map((s) => s.studentId)))}>Select all</Button>
        <Button variant="outline" onClick={() => setSelected(new Set())}>Clear</Button>
      </div>
      <div className="border rounded-md max-h-80 overflow-y-auto">
        {filtered.map((s) => (
          <label key={s.studentId} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 border-b last:border-b-0 cursor-pointer">
            <Checkbox checked={selected.has(s.studentId)} onCheckedChange={() => toggle(s.studentId)} />
            <div className="flex-1">
              <div className="text-sm font-medium">{s.name || s.email}</div>
              <div className="text-xs text-slate-500">{s.studentId} · {s.email}</div>
            </div>
          </label>
        ))}
      </div>
      <div className="flex justify-between items-center">
        <span className="text-sm text-slate-500">{selected.size} selected</span>
        <Button onClick={() => save.mutate()} disabled={save.isPending} className="bg-emerald-600 hover:bg-emerald-700">{save.isPending ? "Saving..." : "Save assignments"}</Button>
      </div>
    </div>
  );
}

function SubmissionRow({ t, id, totalMarks }: { t: Target; id: number; totalMarks: number }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [score, setScore] = useState(t.score ?? 0);
  const [feedback, setFeedback] = useState(t.feedback ?? "");

  const hasSubmission = !!(t.submittedAt);
  const hasFile = !!(t.submissionFileName && t.submissionFileData);
  const hasText = !!(t.submissionText);

  const grade = useMutation({
    mutationFn: () => api(`/instructor/assignment-targets/${t.id}/grade`, { method: "PUT", body: { score, feedback } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["assignment", id] }); toast({ title: "Grade saved" }); setExpanded(false); },
  });

  function downloadFile() {
    if (!hasFile) return;
    const link = document.createElement("a");
    link.href = `data:${t.submissionFileType};base64,${t.submissionFileData}`;
    link.download = t.submissionFileName!;
    link.click();
  }

  return (
    <div className={`border rounded-lg overflow-hidden ${hasSubmission ? "border-slate-200" : "border-dashed border-slate-200"}`}>
      <div className="flex items-center justify-between px-4 py-3 bg-white">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
            {(t.studentName || t.studentId).charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="font-medium text-sm text-slate-900 truncate">{t.studentName || t.studentId}</div>
            <div className="text-xs text-slate-500 truncate">{t.studentId}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {hasFile && (
            <button onClick={downloadFile} title={t.submissionFileName!} className="flex items-center gap-1 text-xs px-2 py-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200">
              <Paperclip className="w-3 h-3" />
              <span className="max-w-[100px] truncate">{t.submissionFileName}</span>
              <Download className="w-3 h-3 ml-0.5" />
            </button>
          )}
          <Badge variant={t.status === "graded" ? "default" : t.status === "submitted" ? "secondary" : "outline"} className="capitalize">
            {t.status ?? "assigned"}
          </Badge>
          <span className="text-sm font-medium min-w-[50px] text-right">{t.score ?? "—"} / {totalMarks}</span>
          {hasSubmission && (
            <Button size="sm" variant="ghost" onClick={() => setExpanded(!expanded)} className="h-7 w-7 p-0">
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          )}
          {!hasSubmission && <span className="text-xs text-slate-400 italic">Not submitted</span>}
        </div>
      </div>

      {expanded && (
        <div className="border-t bg-slate-50 p-4 space-y-3">
          <div className="text-xs text-slate-500">
            Submitted: {t.submittedAt ? new Date(t.submittedAt).toLocaleString() : "—"}
          </div>

          {hasText && (
            <div>
              <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Student notes</Label>
              <div className="mt-1 p-3 bg-white border rounded text-sm text-slate-700 whitespace-pre-wrap max-h-48 overflow-y-auto">
                {t.submissionText}
              </div>
            </div>
          )}

          {hasFile && (
            <div>
              <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Attached file</Label>
              <button
                onClick={downloadFile}
                className="mt-1 flex items-center gap-2 w-full p-3 bg-white border rounded text-sm text-blue-700 hover:bg-blue-50 hover:border-blue-300 transition-colors text-left"
              >
                <FileText className="w-5 h-5 flex-shrink-0" />
                <span className="flex-1 truncate font-medium">{t.submissionFileName}</span>
                <Download className="w-4 h-4 flex-shrink-0" />
              </button>
            </div>
          )}

          {!hasText && !hasFile && (
            <p className="text-sm text-slate-400 italic">Student submitted without any text or file.</p>
          )}

          <div className="border-t pt-3 space-y-2">
            <Label className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Grade</Label>
            <div className="flex gap-3 items-end">
              <div className="w-32">
                <Label className="text-xs text-slate-500">Score / {totalMarks}</Label>
                <Input type="number" min={0} max={totalMarks} value={score} onChange={(e) => setScore(Number(e.target.value))} className="mt-1 h-8" />
              </div>
              <div className="flex-1">
                <Label className="text-xs text-slate-500">Feedback for student</Label>
                <Input value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Optional feedback..." className="mt-1 h-8" />
              </div>
              <Button size="sm" onClick={() => grade.mutate()} disabled={grade.isPending} className="bg-emerald-600 hover:bg-emerald-700 h-8">
                {grade.isPending ? "Saving..." : "Save grade"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SubmissionsTab({ id, targets, totalMarks }: { id: number; targets: Target[]; totalMarks: number }) {
  const submitted = targets.filter(t => t.submittedAt);
  const pending = targets.filter(t => !t.submittedAt);

  return (
    <div className="space-y-3 pt-2">
      {targets.length === 0 && (
        <p className="text-sm text-slate-500 text-center py-6">Assign students first.</p>
      )}

      {submitted.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Submitted ({submitted.length})
          </p>
          {submitted.map(t => <SubmissionRow key={t.id} t={t} id={id} totalMarks={totalMarks} />)}
        </div>
      )}

      {pending.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Not submitted ({pending.length})
          </p>
          {pending.map(t => <SubmissionRow key={t.id} t={t} id={id} totalMarks={totalMarks} />)}
        </div>
      )}
    </div>
  );
}
