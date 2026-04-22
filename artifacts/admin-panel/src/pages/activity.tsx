import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { CheckSquare, MessageSquare, Calendar } from "lucide-react";

type Activity = {
  recentTasks: { id: number; studentId: string; title: string; deadlineDate: string; createdAt: string | null }[];
  scheduleCount: number;
  chatSessions: number;
};

export default function ActivityPage() {
  const { data, isLoading } = useQuery<Activity>({ queryKey: ["admin-activity"], queryFn: () => apiGet("/admin/activity") });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Student Activity</h1>
        <p className="text-sm text-muted-foreground">Overview of student usage across the platform</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total Tasks Created", value: data?.recentTasks.length ?? 0, icon: CheckSquare, color: "bg-indigo-500", note: "shown: last 50" },
          { label: "Schedule Entries", value: data?.scheduleCount ?? 0, icon: Calendar, color: "bg-green-500" },
          { label: "Chat Sessions", value: data?.chatSessions ?? 0, icon: MessageSquare, color: "bg-cyan-500" },
        ].map(card => (
          <div key={card.label} className="bg-white border border-border rounded-xl p-5 flex gap-4 items-start">
            <div className={`w-10 h-10 rounded-lg ${card.color} flex items-center justify-center flex-shrink-0`}>
              <card.icon className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{isLoading ? "…" : card.value}</p>
              <p className="text-xs text-muted-foreground">{card.label}</p>
              {"note" in card && card.note && <p className="text-xs text-muted-foreground/60">{card.note}</p>}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="font-semibold text-foreground">Recent Student Tasks</h2>
          <p className="text-xs text-muted-foreground">Last 50 tasks across all students</p>
        </div>
        {isLoading ? (
          <div className="py-12 text-center text-muted-foreground text-sm">Loading...</div>
        ) : !data?.recentTasks.length ? (
          <div className="py-12 text-center text-muted-foreground text-sm">No tasks yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Student ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Task</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Deadline</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Created</th>
              </tr>
            </thead>
            <tbody>
              {data.recentTasks.map(t => (
                <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{t.studentId}</td>
                  <td className="px-4 py-3 font-medium">{t.title}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{t.deadlineDate}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{t.createdAt ? new Date(t.createdAt).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
