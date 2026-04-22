import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { HeadphonesIcon, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

const TOKEN_KEY = "campus_student_token";

interface SupportTicket {
  id: number;
  subject: string;
  message: string;
  category: string | null;
  status: string | null;
  response: string | null;
  createdAt: string | null;
}

function statusStyle(s: string | null) {
  if (s === "resolved") return "bg-green-100 text-green-700";
  if (s === "in_progress") return "bg-blue-100 text-blue-700";
  if (s === "open") return "bg-yellow-100 text-yellow-700";
  return "bg-muted text-muted-foreground";
}

export default function Support() {
  const { student } = useAuth();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("general");
  const [error, setError] = useState("");

  const { data: tickets = [], isLoading } = useQuery<SupportTicket[]>({
    queryKey: ["support", student?.studentId],
    enabled: !!student,
    queryFn: async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(`/api/support/${student!.studentId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const submit = useMutation({
    mutationFn: async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch(`/api/support/${student!.studentId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ subject, message, category }),
      });
      if (!res.ok) throw new Error("Failed to submit");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["support", student?.studentId] });
      setShowForm(false);
      setSubject(""); setMessage(""); setCategory("general"); setError("");
    },
    onError: () => setError("Failed to submit. Please try again."),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <HeadphonesIcon className="h-6 w-6 text-primary" /> Support
          </h1>
          <p className="text-muted-foreground mt-1">Submit a ticket or view responses from the admin</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} size="sm" className="gap-2">
          {showForm ? <><X className="h-4 w-4" /> Cancel</> : <><Plus className="h-4 w-4" /> New Ticket</>}
        </Button>
      </div>

      {showForm && (
        <Card className="border-primary/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Submit a Support Request</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm">
                <option value="general">General</option>
                <option value="academic">Academic</option>
                <option value="technical">Technical</option>
                <option value="financial">Financial</option>
                <option value="housing">Housing</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Input placeholder="Brief summary of your issue" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Message</Label>
              <Textarea placeholder="Describe your issue in detail..." value={message} onChange={(e) => setMessage(e.target.value)} rows={4} />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button onClick={() => { if (!subject.trim() || !message.trim()) { setError("Subject and message are required."); return; } submit.mutate(); }} disabled={submit.isPending} className="w-full">
              {submit.isPending ? "Submitting..." : "Submit Ticket"}
            </Button>
          </CardContent>
        </Card>
      )}

      {isLoading && (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
      )}

      {!isLoading && tickets.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <HeadphonesIcon className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>No support tickets yet. Click "New Ticket" to get help.</p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {tickets.map((t) => (
          <Card key={t.id} className="hover:shadow-sm transition-shadow">
            <CardHeader className="pb-2 pt-4 px-4">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-sm font-semibold">{t.subject}</CardTitle>
                <span className={cn("text-xs font-medium px-2 py-0.5 rounded-md flex-shrink-0 capitalize", statusStyle(t.status))}>
                  {(t.status ?? "open").replace("_", " ")}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {t.category && <Badge variant="outline" className="text-xs">{t.category}</Badge>}
                {t.createdAt && <p className="text-xs text-muted-foreground">{new Date(t.createdAt).toLocaleDateString("en-SA", { month: "short", day: "numeric", year: "numeric" })}</p>}
              </div>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-3">
              <p className="text-sm text-muted-foreground">{t.message}</p>
              {t.response && (
                <div className="rounded-md bg-primary/5 border border-primary/20 p-3">
                  <p className="text-xs font-semibold text-primary mb-1">Admin Response:</p>
                  <p className="text-sm">{t.response}</p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
