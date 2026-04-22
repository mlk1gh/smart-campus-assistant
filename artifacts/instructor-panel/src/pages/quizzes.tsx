/**
 * Instructor Quizzes Page
 * -----------------------
 * Allows an instructor to fully author and operate quizzes:
 *   - Create a new quiz (course code, title, duration).
 *   - In the manage dialog (4 tabs):
 *       Settings    – edit metadata, open/close window, publish toggle, shuffle.
 *       Questions   – add MCQ / True-False / Short / Essay questions, set marks
 *                     and correct answers.
 *       Assign      – select the students who can take the quiz.
 *       Submissions – view per-student submission, score and feedback.
 *
 * Auto-grading for MCQ and True-False is performed server-side on submit
 * (see `/api/student/quizzes/:id/submit`). Short/essay questions remain
 * pending until the instructor enters a manual score.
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Pencil, Trash2, Users, FileText, ListChecks, Send, Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Quiz {
  id: number; courseCode: string; courseName: string | null; title: string;
  description: string | null; durationMinutes: number | null; totalMarks: number | null;
  openAt: string | null; closeAt: string | null; isPublished: boolean | null;
  shuffleQuestions: boolean | null;
}
interface Question {
  id?: number; type: "mcq" | "truefalse" | "short" | "essay";
  question: string; options?: string[] | null; correctAnswer?: string | null; marks?: number;
}
interface QuizDetail extends Quiz {
  questions: Question[];
  assignedStudentIds: string[];
}
interface Student { studentId: string; name: string | null; email: string; college: string | null }
interface Submission {
  id: number; studentId: string; studentName: string | null;
  score: number | null; totalMarks: number | null; status: string | null;
  submittedAt: string | null; feedback: string | null; answers: unknown;
}

export default function QuizzesPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const { data: quizzes = [] } = useQuery({ queryKey: ["quizzes"], queryFn: () => api<Quiz[]>("/instructor/quizzes") });

  const del = useMutation({
    mutationFn: (id: number) => api(`/instructor/quizzes/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["quizzes"] }); toast({ title: "Quiz deleted" }); },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Quizzes</h1>
          <p className="text-slate-500 mt-1">Build, assign and grade student quizzes.</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="w-4 h-4 mr-2" /> New Quiz
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {quizzes.map((q) => (
          <Card key={q.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base">{q.title}</CardTitle>
                {q.isPublished ? <Badge className="bg-emerald-600">Published</Badge> : <Badge variant="secondary">Draft</Badge>}
              </div>
              <div className="text-xs text-slate-500">{q.courseCode} {q.courseName ? `· ${q.courseName}` : ""}</div>
            </CardHeader>
            <CardContent className="space-y-2">
              {q.description && <p className="text-sm text-slate-600 line-clamp-2">{q.description}</p>}
              <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                <span>⏱ {q.durationMinutes} min</span>
                <span>· {q.totalMarks} pts</span>
              </div>
              <div className="flex gap-2 pt-2">
                <Button size="sm" variant="outline" onClick={() => setEditingId(q.id)}>
                  <Pencil className="w-3.5 h-3.5 mr-1" /> Manage
                </Button>
                <Button size="sm" variant="outline" onClick={() => { if (confirm("Delete this quiz?")) del.mutate(q.id); }}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {quizzes.length === 0 && (
          <div className="col-span-full text-center text-slate-500 py-12">No quizzes yet — click <b>New Quiz</b> to create one.</div>
        )}
      </div>

      <CreateQuizDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={(id) => { setCreateOpen(false); setEditingId(id); }} />
      {editingId !== null && <ManageQuizDialog quizId={editingId} onClose={() => setEditingId(null)} />}
    </div>
  );
}

function CreateQuizDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (v: boolean) => void; onCreated: (id: number) => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [form, setForm] = useState({ courseCode: "", courseName: "", title: "", description: "", durationMinutes: 30 });

  const create = useMutation({
    mutationFn: () => api<Quiz>("/instructor/quizzes", { method: "POST", body: form }),
    onSuccess: (q) => {
      qc.invalidateQueries({ queryKey: ["quizzes"] });
      toast({ title: "Quiz created" });
      setForm({ courseCode: "", courseName: "", title: "", description: "", durationMinutes: 30 });
      onCreated(q.id);
    },
    onError: (e) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Create new quiz</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Course code *</Label><Input value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} placeholder="CS101" /></div>
            <div><Label>Course name</Label><Input value={form.courseName} onChange={(e) => setForm({ ...form, courseName: e.target.value })} placeholder="Intro to CS" /></div>
          </div>
          <div><Label>Title *</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Midterm Quiz" /></div>
          <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /></div>
          <div><Label>Duration (minutes)</Label><Input type="number" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => create.mutate()} disabled={!form.courseCode || !form.title || create.isPending} className="bg-emerald-600 hover:bg-emerald-700">
            {create.isPending ? "Creating..." : "Create & manage"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ManageQuizDialog({ quizId, onClose }: { quizId: number; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: quiz } = useQuery({
    queryKey: ["quiz", quizId],
    queryFn: () => api<QuizDetail>(`/instructor/quizzes/${quizId}`),
  });

  if (!quiz) return null;

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{quiz.title}</DialogTitle>
          <p className="text-sm text-slate-500">{quiz.courseCode} {quiz.courseName ? `· ${quiz.courseName}` : ""}</p>
        </DialogHeader>
        <Tabs defaultValue="settings">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="settings"><FileText className="w-4 h-4 mr-1" /> Settings</TabsTrigger>
            <TabsTrigger value="questions"><ListChecks className="w-4 h-4 mr-1" /> Questions</TabsTrigger>
            <TabsTrigger value="students"><Users className="w-4 h-4 mr-1" /> Assign</TabsTrigger>
            <TabsTrigger value="submissions"><Send className="w-4 h-4 mr-1" /> Submissions</TabsTrigger>
          </TabsList>
          <TabsContent value="settings"><QuizSettings quiz={quiz} onSaved={() => qc.invalidateQueries({ queryKey: ["quiz", quizId] })} /></TabsContent>
          <TabsContent value="questions"><QuestionsEditor quiz={quiz} onSaved={() => { qc.invalidateQueries({ queryKey: ["quiz", quizId] }); qc.invalidateQueries({ queryKey: ["quizzes"] }); toast({ title: "Questions saved" }); }} /></TabsContent>
          <TabsContent value="students"><AssignStudents quizId={quiz.id} initial={quiz.assignedStudentIds} /></TabsContent>
          <TabsContent value="submissions"><SubmissionsList quizId={quiz.id} /></TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function QuizSettings({ quiz, onSaved }: { quiz: QuizDetail; onSaved: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    title: quiz.title, description: quiz.description || "",
    courseCode: quiz.courseCode, courseName: quiz.courseName || "",
    durationMinutes: quiz.durationMinutes || 30,
    openAt: quiz.openAt ? quiz.openAt.slice(0, 16) : "",
    closeAt: quiz.closeAt ? quiz.closeAt.slice(0, 16) : "",
    isPublished: !!quiz.isPublished,
    shuffleQuestions: !!quiz.shuffleQuestions,
  });
  const save = useMutation({
    mutationFn: () => api(`/instructor/quizzes/${quiz.id}`, { method: "PUT", body: form }),
    onSuccess: () => { toast({ title: "Saved" }); onSaved(); },
  });

  return (
    <div className="space-y-3 pt-2">
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Course code</Label><Input value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} /></div>
        <div><Label>Course name</Label><Input value={form.courseName} onChange={(e) => setForm({ ...form, courseName: e.target.value })} /></div>
      </div>
      <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
      <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></div>
      <div className="grid grid-cols-3 gap-3">
        <div><Label>Duration (min)</Label><Input type="number" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })} /></div>
        <div><Label>Opens at</Label><Input type="datetime-local" value={form.openAt} onChange={(e) => setForm({ ...form, openAt: e.target.value })} /></div>
        <div><Label>Closes at</Label><Input type="datetime-local" value={form.closeAt} onChange={(e) => setForm({ ...form, closeAt: e.target.value })} /></div>
      </div>
      <div className="flex gap-6">
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={form.isPublished} onCheckedChange={(v) => setForm({ ...form, isPublished: !!v })} /> Published</label>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={form.shuffleQuestions} onCheckedChange={(v) => setForm({ ...form, shuffleQuestions: !!v })} /> Shuffle questions</label>
      </div>
      <Button onClick={() => save.mutate()} disabled={save.isPending} className="bg-emerald-600 hover:bg-emerald-700">{save.isPending ? "Saving..." : "Save"}</Button>
    </div>
  );
}

function QuestionsEditor({ quiz, onSaved }: { quiz: QuizDetail; onSaved: () => void }) {
  const [questions, setQuestions] = useState<Question[]>(
    quiz.questions.length > 0 ? quiz.questions : []
  );
  const save = useMutation({
    mutationFn: () => api(`/instructor/quizzes/${quiz.id}/questions`, { method: "PUT", body: { questions } }),
    onSuccess: onSaved,
  });

  function add(type: Question["type"]) {
    const base: Question = { type, question: "", marks: 1 };
    if (type === "mcq") { base.options = ["", "", "", ""]; base.correctAnswer = ""; }
    if (type === "truefalse") { base.correctAnswer = "true"; }
    setQuestions([...questions, base]);
  }
  function update(i: number, patch: Partial<Question>) {
    setQuestions(questions.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  }
  function remove(i: number) {
    setQuestions(questions.filter((_, idx) => idx !== i));
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= questions.length) return;
    const next = [...questions];
    [next[i], next[j]] = [next[j], next[i]];
    setQuestions(next);
  }

  return (
    <div className="space-y-3 pt-2">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => add("mcq")}>+ Multiple choice</Button>
        <Button size="sm" variant="outline" onClick={() => add("truefalse")}>+ True / False</Button>
        <Button size="sm" variant="outline" onClick={() => add("short")}>+ Short answer</Button>
        <Button size="sm" variant="outline" onClick={() => add("essay")}>+ Essay</Button>
      </div>
      {questions.map((q, i) => (
        <Card key={i}>
          <CardContent className="pt-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs text-slate-500">Q{i + 1} · {q.type}</div>
              <div className="flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => move(i, -1)}>↑</Button>
                <Button size="sm" variant="ghost" onClick={() => move(i, 1)}>↓</Button>
                <Button size="sm" variant="ghost" onClick={() => remove(i)}><Trash2 className="w-4 h-4" /></Button>
              </div>
            </div>
            <Textarea placeholder="Question text" value={q.question} onChange={(e) => update(i, { question: e.target.value })} rows={2} />
            {q.type === "mcq" && (
              <div className="space-y-2 pl-2">
                {(q.options || []).map((opt, oi) => (
                  <div key={oi} className="flex items-center gap-2">
                    <input type="radio" name={`correct-${i}`} checked={q.correctAnswer === opt && opt !== ""} onChange={() => update(i, { correctAnswer: opt })} />
                    <Input value={opt} onChange={(e) => {
                      const opts = [...(q.options || [])];
                      const old = opts[oi];
                      opts[oi] = e.target.value;
                      const patch: Partial<Question> = { options: opts };
                      if (q.correctAnswer === old) patch.correctAnswer = e.target.value;
                      update(i, patch);
                    }} placeholder={`Option ${oi + 1}`} />
                    <Button size="sm" variant="ghost" onClick={() => update(i, { options: (q.options || []).filter((_, k) => k !== oi) })}>×</Button>
                  </div>
                ))}
                <Button size="sm" variant="outline" onClick={() => update(i, { options: [...(q.options || []), ""] })}>+ Option</Button>
                <p className="text-xs text-slate-500">Click the radio next to the correct option.</p>
              </div>
            )}
            {q.type === "truefalse" && (
              <Select value={q.correctAnswer ?? "true"} onValueChange={(v) => update(i, { correctAnswer: v })}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">True</SelectItem>
                  <SelectItem value="false">False</SelectItem>
                </SelectContent>
              </Select>
            )}
            {q.type === "short" && (
              <Input placeholder="Expected answer (used for reference; manual grading)" value={q.correctAnswer ?? ""} onChange={(e) => update(i, { correctAnswer: e.target.value })} />
            )}
            <div className="flex items-center gap-2"><Label className="text-xs">Marks</Label><Input type="number" className="w-24" value={q.marks ?? 1} onChange={(e) => update(i, { marks: Number(e.target.value) })} /></div>
          </CardContent>
        </Card>
      ))}
      {questions.length === 0 && <p className="text-sm text-slate-500 text-center py-8">No questions yet. Add one above.</p>}
      <Button onClick={() => save.mutate()} disabled={save.isPending} className="bg-emerald-600 hover:bg-emerald-700">
        <Upload className="w-4 h-4 mr-2" /> {save.isPending ? "Saving..." : "Save questions"}
      </Button>
    </div>
  );
}

function AssignStudents({ quizId, initial }: { quizId: number; initial: string[] }) {
  const { toast } = useToast();
  const { data: students = [] } = useQuery({ queryKey: ["students"], queryFn: () => api<Student[]>("/instructor/students") });
  const [selected, setSelected] = useState<Set<string>>(new Set(initial));
  const [search, setSearch] = useState("");

  const save = useMutation({
    mutationFn: () => api(`/instructor/quizzes/${quizId}/assignments`, { method: "PUT", body: { studentIds: Array.from(selected) } }),
    onSuccess: () => toast({ title: `Assigned to ${selected.size} student(s)` }),
  });

  const filtered = students.filter((s) => {
    const t = search.toLowerCase();
    return !t || s.studentId.toLowerCase().includes(t) || (s.name || "").toLowerCase().includes(t) || s.email.toLowerCase().includes(t);
  });

  function toggle(sid: string) {
    const next = new Set(selected);
    if (next.has(sid)) next.delete(sid); else next.add(sid);
    setSelected(next);
  }

  return (
    <div className="space-y-3 pt-2">
      <div className="flex gap-2">
        <Input placeholder="Search by name, ID, or email" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button variant="outline" onClick={() => setSelected(new Set(filtered.map((s) => s.studentId)))}>Select all</Button>
        <Button variant="outline" onClick={() => setSelected(new Set())}>Clear</Button>
      </div>
      <div className="border rounded-md max-h-80 overflow-y-auto">
        {filtered.map((s) => (
          <label key={s.studentId} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 border-b last:border-b-0 cursor-pointer">
            <Checkbox checked={selected.has(s.studentId)} onCheckedChange={() => toggle(s.studentId)} />
            <div className="flex-1">
              <div className="text-sm font-medium">{s.name || s.email}</div>
              <div className="text-xs text-slate-500">{s.studentId} · {s.email} {s.college ? `· ${s.college}` : ""}</div>
            </div>
          </label>
        ))}
        {filtered.length === 0 && <p className="text-sm text-slate-500 text-center py-6">No students found.</p>}
      </div>
      <div className="flex justify-between items-center">
        <span className="text-sm text-slate-500">{selected.size} selected</span>
        <Button onClick={() => save.mutate()} disabled={save.isPending} className="bg-emerald-600 hover:bg-emerald-700">{save.isPending ? "Saving..." : "Save assignments"}</Button>
      </div>
    </div>
  );
}

function SubmissionsList({ quizId }: { quizId: number }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: subs = [] } = useQuery({ queryKey: ["submissions", quizId], queryFn: () => api<Submission[]>(`/instructor/quizzes/${quizId}/submissions`) });
  const [editing, setEditing] = useState<Submission | null>(null);
  const [score, setScore] = useState<number>(0);
  const [feedback, setFeedback] = useState("");

  const grade = useMutation({
    mutationFn: () => api(`/instructor/submissions/${editing!.id}`, { method: "PUT", body: { score, feedback } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["submissions", quizId] }); toast({ title: "Graded" }); setEditing(null); },
  });

  return (
    <div className="space-y-2 pt-2">
      {subs.length === 0 && <p className="text-sm text-slate-500 text-center py-6">No submissions yet.</p>}
      {subs.map((s) => (
        <div key={s.id} className="flex items-center justify-between p-3 border rounded-md">
          <div>
            <div className="font-medium text-sm">{s.studentName || s.studentId}</div>
            <div className="text-xs text-slate-500">{s.studentId} · {s.submittedAt ? new Date(s.submittedAt).toLocaleString() : ""}</div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm">{s.score ?? "—"} / {s.totalMarks ?? "?"}</span>
            <Badge variant={s.status === "graded" ? "default" : "secondary"}>{s.status}</Badge>
            <Button size="sm" variant="outline" onClick={() => { setEditing(s); setScore(s.score ?? 0); setFeedback(s.feedback ?? ""); }}>Grade</Button>
          </div>
        </div>
      ))}
      {editing && (
        <Dialog open onOpenChange={(v) => !v && setEditing(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Grade submission</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="text-sm"><b>{editing.studentName || editing.studentId}</b></div>
              <div className="bg-slate-50 p-3 rounded text-xs max-h-60 overflow-y-auto">
                <pre className="whitespace-pre-wrap">{JSON.stringify(editing.answers, null, 2)}</pre>
              </div>
              <div><Label>Score</Label><Input type="number" value={score} onChange={(e) => setScore(Number(e.target.value))} /></div>
              <div><Label>Feedback</Label><Textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={3} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button onClick={() => grade.mutate()} disabled={grade.isPending} className="bg-emerald-600 hover:bg-emerald-700">{grade.isPending ? "Saving..." : "Save grade"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
