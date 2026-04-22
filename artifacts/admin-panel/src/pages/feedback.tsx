import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { Star } from "lucide-react";

type Feedback = { id: number; studentId: string | null; rating: number; comment: string | null; category: string | null; submittedAt: string | null };

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`h-3.5 w-3.5 ${i <= rating ? "text-yellow-400 fill-yellow-400" : "text-gray-200 fill-gray-200"}`} />
      ))}
    </div>
  );
}

export default function FeedbackPage() {
  const { data = [], isLoading } = useQuery<Feedback[]>({ queryKey: ["admin-feedback"], queryFn: () => apiGet("/admin/feedback") });

  const avg = data.length > 0 ? (data.reduce((s, f) => s + f.rating, 0) / data.length).toFixed(1) : "N/A";
  const dist = [5,4,3,2,1].map(r => ({ r, count: data.filter(f => f.rating === r).length }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Student Feedback</h1>
        <p className="text-sm text-muted-foreground">{data.length} total responses</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-border rounded-xl p-5">
          <p className="text-sm text-muted-foreground mb-1">Average Rating</p>
          <p className="text-4xl font-bold text-foreground">{avg}</p>
          <div className="flex mt-1">{typeof avg === "string" && avg !== "N/A" && <Stars rating={Math.round(Number(avg))} />}</div>
        </div>
        <div className="bg-white border border-border rounded-xl p-5">
          <p className="text-sm text-muted-foreground mb-3">Rating Distribution</p>
          {dist.map(({ r, count }) => (
            <div key={r} className="flex items-center gap-2 mb-1.5">
              <span className="text-xs w-4 text-right">{r}</span>
              <Star className="h-3 w-3 text-yellow-400 fill-yellow-400 flex-shrink-0" />
              <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                <div className="h-2 bg-yellow-400 rounded-full" style={{ width: data.length > 0 ? `${(count/data.length)*100}%` : "0%" }} />
              </div>
              <span className="text-xs text-muted-foreground w-6">{count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-border rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="py-12 text-center text-muted-foreground text-sm">Loading...</div>
        ) : data.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground text-sm">No feedback yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Rating</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Category</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Comment</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Student</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Date</th>
              </tr>
            </thead>
            <tbody>
              {data.map(f => (
                <tr key={f.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-3"><Stars rating={f.rating} /></td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{f.category ?? "—"}</td>
                  <td className="px-4 py-3 max-w-xs text-foreground/80">{f.comment ?? <span className="text-muted-foreground italic">No comment</span>}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs font-mono">{f.studentId ?? "Anonymous"}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{f.submittedAt ? new Date(f.submittedAt).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
