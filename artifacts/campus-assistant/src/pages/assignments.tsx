/**
 * Student Assignments Page
 * ------------------------
 * Shows the student two sources of assignments:
 *   1. Legacy course assignments fetched from `/api/assignments/:studentId`.
 *   2. Instructor-created assignments fetched from `/api/student/instructor-assignments`.
 *
 * For instructor-created assignments the student can:
 *   - Open a "Submit" dialog
 *   - Optionally write a note
 *   - Optionally attach a file (max 10MB) which is encoded as base64 and sent to the API.
 *   - Re-download their previously submitted file.
 *   - View the score and feedback once the instructor grades it.
 */
import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { BookMarked, Upload, FileText, X, Download } from "lucide-react";
import { cn } from "@/lib/utils";

const TOKEN_KEY = "campus_student_token";

interface LegacyAssignment {
  id: number; courseName: string; title: string; description: string | null;
  dueDate: string | null; status: string | null; maxScore: number | null; score: number | null;
}
interface InstructorAssignment {
  id: number; courseCode: string; courseName: string | null; title: string;
  description: string | null; dueDate: string | null; totalMarks: number | null;
  target: {
    id: number; status: string | null; score: number | null; feedback: string | null;
    submissionText: string | null; submittedAt: string | null;
    submissionFileName: string | null; submissionFileType: string | null;
    submissionFileData: string | null;
  } | null;
}

function authHeaders(): Record<string, string> {
  const t = localStorage.getItem(TOKEN_KEY);
  return t ? { Authorization: `Bearer ${t}` } : {};
}

function dueBadge(dueDate: string | null, status: string | null) {
  if (status === "submitted" || status === "graded") return { label: status, cls: "bg-green-100 text-green-700" };
  if (!dueDate) return null;
  const d = new Date(dueDate);
  const now = new Date();
  const diff = Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diff < 0) return { label: "Overdue", cls: "bg-red-100 text-red-700" };
  if (diff <= 2) return { label: `Due in ${diff}d`, cls: "bg-orange-100 text-orange-700" };
  if (diff <= 7) return { label: `Due in ${diff}d`, cls: "bg-yellow-100 text-yellow-700" };
  return { label: `Due ${new Date(dueDate).toLocaleDateString("en-SA", { month: "short", day: "numeric" })}`, cls: "bg-blue-100 text-blue-700" };
}

export default function Assignments() {
  const { student } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: legacy = [], isLoading: l1 } = useQuery<LegacyAssignment[]>({
    queryKey: ["assignments", student?.studentId],
    enabled: !!student,
    queryFn: async () => {
      const res = await fetch(`/api/assignments/${student!.studentId}`, { headers: authHeaders() });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: instructorAssigns = [], isLoading: l2 } = useQuery<InstructorAssignment[]>({
    queryKey: ["instructor-assignments", student?.studentId],
    enabled: !!student,
    queryFn: async () => {
      const res = await fetch(`/api/student/instructor-assignments`, { headers: authHeaders() });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const [submitting, setSubmitting] = useState<InstructorAssignment | null>(null);
  const [text, setText] = useState("");
  const [file, setFile] = useState<{ name: string; type: string; data: string } | null>(null);

  const submit = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/student/instructor-assignments/${submitting!.id}/submit`, {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionText: text,
          fileName: file?.name,
          fileType: file?.type,
          fileData: file?.data,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["instructor-assignments", student?.studentId] });
      toast({ title: "Submitted!", description: "Your submission has been received." });
      setSubmitting(null); setText(""); setFile(null);
    },
    onError: (e: Error) => toast({ title: "Submission failed", description: e.message, variant: "destructive" }),
  });

  function openSubmit(a: InstructorAssignment) {
    setSubmitting(a);
    setText(a.target?.submissionText ?? "");
    setFile(null);
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) {
      toast({ title: "File too large", description: "Max 10MB", variant: "destructive" });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      setFile({ name: f.name, type: f.type || "application/octet-stream", data: base64 });
    };
    reader.readAsDataURL(f);
  }

  function downloadOwn(t: NonNullable<InstructorAssignment["target"]>) {
    if (!t.submissionFileData) return;
    const link = document.createElement("a");
    link.href = `data:${t.submissionFileType};base64,${t.submissionFileData}`;
    link.download = t.submissionFileName || "submission";
    link.click();
  }

  const isLoading = l1 || l2;

  const legacyCards = legacy.map(a => (
    <Card key={`l${a.id}`} className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2 pt-4 px-4">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-sm font-semibold">{a.title}</CardTitle>
          {dueBadge(a.dueDate, a.status) && (
            <span className={cn("text-xs font-medium px-2 py-0.5 rounded-md flex-shrink-0 capitalize", dueBadge(a.dueDate, a.status)!.cls)}>
              {dueBadge(a.dueDate, a.status)!.label}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{a.courseName}</p>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-1">
        {a.description && <p className="text-sm text-muted-foreground line-clamp-2">{a.description}</p>}
        {a.score !== null && a.maxScore !== null && (
          <p className="text-sm font-medium text-foreground">Score: {a.score} / {a.maxScore}</p>
        )}
      </CardContent>
    </Card>
  ));

  const instructorCards = instructorAssigns.map(a => {
    const status = a.target?.status ?? "assigned";
    const isDone = status === "submitted" || status === "graded";
    const badge = dueBadge(a.dueDate, isDone ? status : null);
    return (
      <Card key={`i${a.id}`} className="hover:shadow-md transition-shadow border-primary/30">
        <CardHeader className="pb-2 pt-4 px-4">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-sm font-semibold">{a.title}</CardTitle>
            {badge && (
              <span className={cn("text-xs font-medium px-2 py-0.5 rounded-md flex-shrink-0 capitalize", badge.cls)}>{badge.label}</span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{a.courseCode} · {a.courseName}</p>
        </CardHeader>
        <CardContent className="px-4 pb-4 space-y-2">
          {a.description && <p className="text-sm text-muted-foreground line-clamp-2">{a.description}</p>}
          {status === "graded" && a.target && (
            <p className="text-sm font-medium text-foreground">Score: {a.target.score} / {a.totalMarks ?? 100}</p>
          )}
          {a.target?.feedback && (
            <p className="text-xs italic text-muted-foreground border-l-2 border-primary pl-2">"{a.target.feedback}"</p>
          )}
          {a.target?.submissionFileName && (
            <button onClick={() => downloadOwn(a.target!)} className="flex items-center gap-1 text-xs text-primary hover:underline">
              <FileText className="h-3 w-3" /> {a.target.submissionFileName}
            </button>
          )}
          <div className="pt-1">
            <Button size="sm" variant={isDone ? "outline" : "default"} onClick={() => openSubmit(a)} className="h-8 text-xs">
              <Upload className="h-3 w-3 mr-1" /> {isDone ? "Resubmit" : "Submit"}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  });

  const allCards = [...instructorCards, ...legacyCards];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BookMarked className="h-6 w-6 text-primary" /> Assignments
        </h1>
        <p className="text-muted-foreground mt-1">Track your assignments, submit your work</p>
      </div>

      {isLoading && (
        <div className="grid gap-4 md:grid-cols-2">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      )}

      {!isLoading && allCards.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <BookMarked className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>No assignments yet.</p>
          </CardContent>
        </Card>
      )}

      {allCards.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">{allCards}</div>
      )}

      <Dialog open={!!submitting} onOpenChange={(v) => !v && setSubmitting(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Submit: {submitting?.title}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Notes (optional)</Label>
              <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add any comments for your instructor..." />
            </div>
            <div>
              <Label>Attach file (max 10MB)</Label>
              <input ref={fileInputRef} type="file" onChange={onFileChange} className="hidden" />
              {!file ? (
                <Button type="button" variant="outline" className="w-full mt-1" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="h-4 w-4 mr-2" /> Choose file
                </Button>
              ) : (
                <div className="flex items-center justify-between p-2 border rounded mt-1 bg-muted/50">
                  <div className="flex items-center gap-2 text-sm truncate">
                    <FileText className="h-4 w-4 text-primary flex-shrink-0" />
                    <span className="truncate">{file.name}</span>
                  </div>
                  <Button type="button" size="icon" variant="ghost" onClick={() => setFile(null)} className="h-6 w-6">
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubmitting(null)}>Cancel</Button>
            <Button onClick={() => submit.mutate()} disabled={submit.isPending || (!text && !file)}>
              {submit.isPending ? "Submitting..." : "Submit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suppress unused warning */}
      <span className="hidden"><Download /></span>
    </div>
  );
}
