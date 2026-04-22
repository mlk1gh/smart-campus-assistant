/**
 * Student Quizzes Page
 * --------------------
 * Two views in one page:
 *   1. List view – shows all quizzes assigned to the student, with status
 *      (available, in-progress, submitted, graded) and the score when graded.
 *   2. Take view – when the student clicks "Start", we load the questions and
 *      render a one-question-at-a-time interface with:
 *         - A live countdown timer (auto-submits when time runs out).
 *         - Question navigation dots so they can jump around.
 *         - Different inputs per type (radio for MCQ/True-False, textarea for short/essay).
 *         - A confirm-and-submit step that posts to /student/quizzes/:id/submit.
 *      After submission the result screen appears with the auto-graded score
 *      or a "pending instructor grading" message.
 */
import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { FileQuestion, Clock, CheckCircle, ChevronLeft, ChevronRight, SendHorizonal, Award } from "lucide-react";
import { cn } from "@/lib/utils";

const TOKEN_KEY = "campus_student_token";

interface QuizSummary {
  id: number;
  title: string;
  courseCode: string;
  courseName: string | null;
  durationMinutes: number | null;
  totalMarks: number | null;
  isPublished: boolean;
  openAt: string | null;
  closeAt: string | null;
  submission: {
    id: number;
    score: number | null;
    totalMarks: number | null;
    submittedAt: string | null;
    status: string | null;
    feedback: string | null;
  } | null;
}

interface Question {
  id: number;
  type: string;
  question: string;
  options: string[] | null;
  marks: number | null;
  orderIndex: number | null;
}

interface QuizDetail extends QuizSummary {
  questions: Question[];
  alreadySubmitted: boolean;
}

function authHeaders(): Record<string, string> {
  const t = localStorage.getItem(TOKEN_KEY);
  return t ? { Authorization: `Bearer ${t}`, "Content-Type": "application/json" } : { "Content-Type": "application/json" };
}

function StatusBadge({ q }: { q: QuizSummary }) {
  if (q.submission) {
    if (q.submission.status === "graded")
      return <Badge className="bg-emerald-600">Graded · {q.submission.score ?? "—"}/{q.submission.totalMarks ?? "—"}</Badge>;
    return <Badge variant="secondary">Submitted</Badge>;
  }
  const now = new Date();
  if (q.closeAt && new Date(q.closeAt) < now) return <Badge variant="destructive">Closed</Badge>;
  if (q.openAt && new Date(q.openAt) > now) return <Badge variant="outline">Not open yet</Badge>;
  return <Badge className="bg-blue-600">Open</Badge>;
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

/* ── Take Quiz ── */
function TakeQuiz({ quizId, onDone }: { quizId: number; onDone: () => void }) {
  const qc = useQueryClient();
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [current, setCurrent] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<{ score: number | null; totalMarks: number | null; status: string | null; feedback: string | null } | null>(null);

  const { data: quiz, isLoading } = useQuery<QuizDetail>({
    queryKey: ["quiz-take", quizId],
    queryFn: async () => {
      const res = await fetch(`/api/student/quizzes/${quizId}`, { headers: authHeaders() });
      if (!res.ok) throw new Error("Failed to load quiz");
      return res.json();
    },
  });

  const totalSec = (quiz?.durationMinutes ?? 30) * 60;
  const [timeLeft, setTimeLeft] = useState(totalSec);

  useEffect(() => {
    if (submitted || !quiz) return;
    setTimeLeft((quiz.durationMinutes ?? 30) * 60);
  }, [quiz?.durationMinutes]);

  const submit = useMutation({
    mutationFn: async (ans: Record<number, string>) => {
      const res = await fetch(`/api/student/quizzes/${quizId}/submit`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ answers: ans }),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.error || "Submit failed");
      }
      return res.json();
    },
    onSuccess: (sub) => {
      setSubmitted(true);
      setResult({ score: sub.score, totalMarks: sub.totalMarks, status: sub.status, feedback: sub.feedback });
      qc.invalidateQueries({ queryKey: ["student-quizzes"] });
    },
  });

  const handleSubmit = useCallback(() => {
    if (!quiz || submit.isPending) return;
    const mapped: Record<string, string> = {};
    Object.entries(answers).forEach(([k, v]) => { mapped[k] = v; });
    submit.mutate(answers);
  }, [answers, quiz, submit]);

  useEffect(() => {
    if (submitted || !quiz) return;
    if (timeLeft <= 0) { handleSubmit(); return; }
    const t = setTimeout(() => setTimeLeft((p) => p - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, submitted, quiz, handleSubmit]);

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading quiz…</div>;
  if (!quiz) return null;

  if (quiz.alreadySubmitted && !submitted) {
    const s = quiz.submission;
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={onDone}><ChevronLeft className="h-4 w-4 mr-1" /> Back</Button>
        <Card className="text-center py-8">
          <CardContent>
            <CheckCircle className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
            <h2 className="text-xl font-bold mb-1">Already submitted</h2>
            {s && <p className="text-muted-foreground">Score: <b>{s.score ?? "—"}</b> / {s.totalMarks ?? "—"}</p>}
            {s?.feedback && <p className="mt-2 text-sm italic">"{s.feedback}"</p>}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted && result) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={onDone}><ChevronLeft className="h-4 w-4 mr-1" /> Back to quizzes</Button>
        <Card className="text-center py-10">
          <CardContent className="space-y-3">
            <Award className="h-14 w-14 text-yellow-500 mx-auto" />
            <h2 className="text-2xl font-bold">Quiz submitted!</h2>
            {result.status === "graded" ? (
              <div>
                <p className="text-4xl font-bold text-emerald-600">{result.score} <span className="text-xl text-muted-foreground">/ {result.totalMarks}</span></p>
                <p className="text-muted-foreground mt-1">Auto-graded</p>
              </div>
            ) : (
              <p className="text-muted-foreground">Your answers have been submitted and are awaiting grading.</p>
            )}
            {result.feedback && <p className="text-sm italic text-muted-foreground mt-2">"{result.feedback}"</p>}
          </CardContent>
        </Card>
      </div>
    );
  }

  const questions = quiz.questions;
  if (!questions.length) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={onDone}><ChevronLeft className="h-4 w-4 mr-1" /> Back</Button>
        <p className="text-center text-muted-foreground py-10">This quiz has no questions yet.</p>
      </div>
    );
  }

  const q = questions[current];
  const progress = Math.round(((current + 1) / questions.length) * 100);
  const answered = Object.keys(answers).length;
  const urgent = timeLeft < 60;

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onDone}><ChevronLeft className="h-4 w-4 mr-1" /> Exit</Button>
        <div className={cn("flex items-center gap-2 font-mono text-lg font-bold px-3 py-1 rounded-lg", urgent ? "bg-red-100 text-red-600 animate-pulse" : "bg-slate-100 text-slate-700")}>
          <Clock className="h-4 w-4" /> {formatTime(timeLeft)}
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Question {current + 1} of {questions.length}</span>
          <span>{answered} answered</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Question card */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base leading-relaxed">{q.question}</CardTitle>
            <Badge variant="outline">{q.marks ?? 1} pt{(q.marks ?? 1) !== 1 ? "s" : ""}</Badge>
          </div>
          <p className="text-xs text-muted-foreground capitalize">{q.type}</p>
        </CardHeader>
        <CardContent>
          {(q.type === "mcq" || q.type === "truefalse") && (
            <RadioGroup
              value={answers[q.id] ?? ""}
              onValueChange={(v) => setAnswers((prev) => ({ ...prev, [q.id]: v }))}
              className="space-y-2"
            >
              {(q.type === "truefalse" ? ["true", "false"] : (q.options ?? [])).map((opt) => (
                <label
                  key={opt}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors",
                    answers[q.id] === opt ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                  )}
                >
                  <RadioGroupItem value={opt} id={`opt-${q.id}-${opt}`} />
                  <span className="capitalize">{opt}</span>
                </label>
              ))}
            </RadioGroup>
          )}
          {(q.type === "short" || q.type === "essay") && (
            <Textarea
              placeholder={q.type === "essay" ? "Write your answer here…" : "Short answer…"}
              rows={q.type === "essay" ? 6 : 3}
              value={answers[q.id] ?? ""}
              onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
            />
          )}
        </CardContent>
      </Card>

      {/* Nav buttons */}
      <div className="flex justify-between items-center">
        <Button variant="outline" onClick={() => setCurrent((p) => Math.max(0, p - 1))} disabled={current === 0}>
          <ChevronLeft className="h-4 w-4 mr-1" /> Previous
        </Button>
        <div className="flex gap-1">
          {questions.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={cn(
                "w-7 h-7 rounded text-xs font-medium transition-colors",
                i === current ? "bg-primary text-primary-foreground" : answers[questions[i].id] ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"
              )}
            >
              {i + 1}
            </button>
          ))}
        </div>
        {current < questions.length - 1 ? (
          <Button onClick={() => setCurrent((p) => Math.min(questions.length - 1, p + 1))}>
            Next <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        ) : (
          <Button onClick={handleSubmit} disabled={submit.isPending} className="bg-emerald-600 hover:bg-emerald-700">
            <SendHorizonal className="h-4 w-4 mr-2" /> {submit.isPending ? "Submitting…" : "Submit quiz"}
          </Button>
        )}
      </div>
    </div>
  );
}

/* ── Main Quizzes page ── */
export default function Quizzes() {
  const { student } = useAuth();
  const [taking, setTaking] = useState<number | null>(null);

  const { data: quizzes = [], isLoading } = useQuery<QuizSummary[]>({
    queryKey: ["student-quizzes", student?.studentId],
    enabled: !!student,
    queryFn: async () => {
      const res = await fetch("/api/student/quizzes", { headers: authHeaders() });
      if (!res.ok) return [];
      return res.json();
    },
  });

  if (taking !== null) {
    return <TakeQuiz quizId={taking} onDone={() => setTaking(null)} />;
  }

  const pending = quizzes.filter((q) => !q.submission);
  const done = quizzes.filter((q) => !!q.submission);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10">
          <FileQuestion className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold">My Quizzes</h1>
          <p className="text-sm text-muted-foreground">Quizzes assigned to you by your instructors</p>
        </div>
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[1, 2].map((i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
        </div>
      )}

      {!isLoading && quizzes.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <FileQuestion className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>No quizzes assigned to you yet.</p>
          </CardContent>
        </Card>
      )}

      {pending.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Pending ({pending.length})</h2>
          {pending.map((q) => <QuizCard key={q.id} q={q} onTake={() => setTaking(q.id)} />)}
        </section>
      )}

      {done.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Completed ({done.length})</h2>
          {done.map((q) => <QuizCard key={q.id} q={q} onTake={() => setTaking(q.id)} />)}
        </section>
      )}
    </div>
  );
}

function QuizCard({ q, onTake }: { q: QuizSummary; onTake: () => void }) {
  const canTake = !q.submission &&
    (!q.closeAt || new Date(q.closeAt) > new Date()) &&
    (!q.openAt || new Date(q.openAt) <= new Date());

  return (
    <Card className={cn("hover:shadow-md transition-shadow", q.submission ? "opacity-80" : "")}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="font-semibold text-sm truncate">{q.title}</span>
              <StatusBadge q={q} />
            </div>
            <p className="text-xs text-muted-foreground">{q.courseCode}{q.courseName ? ` · ${q.courseName}` : ""}</p>
            <div className="flex flex-wrap gap-3 mt-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {q.durationMinutes} min</span>
              <span>{q.totalMarks} pts</span>
              {q.closeAt && <span>Closes {new Date(q.closeAt).toLocaleDateString()}</span>}
            </div>
            {q.submission?.feedback && (
              <p className="mt-2 text-xs italic text-muted-foreground">"{q.submission.feedback}"</p>
            )}
          </div>
          <Button
            size="sm"
            onClick={onTake}
            disabled={!canTake && !q.submission}
            className={cn(canTake ? "bg-primary hover:bg-primary/90" : "opacity-60")}
            variant={q.submission ? "outline" : "default"}
          >
            {q.submission ? "View result" : "Start quiz"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
