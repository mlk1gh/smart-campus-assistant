import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

type Ticket = {
  id: number; studentId: string; studentEmail: string | null; subject: string;
  description: string; category: string | null; priority: string | null;
  status: string | null; assignedTo: string | null; response: string | null;
  createdAt: string | null; updatedAt: string | null;
};

const STATUS_COLORS: Record<string, string> = {
  open: "bg-red-100 text-red-700",
  "in-progress": "bg-yellow-100 text-yellow-700",
  resolved: "bg-green-100 text-green-700",
  closed: "bg-gray-100 text-gray-500",
};

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-blue-50 text-blue-500",
  normal: "bg-gray-100 text-gray-600",
  high: "bg-orange-100 text-orange-600",
  urgent: "bg-red-100 text-red-700",
};

export default function SupportPage() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [form, setForm] = useState({ status: "", response: "", assignedTo: "" });
  const [search, setSearch] = useState("");

  const { data = [], isLoading } = useQuery<Ticket[]>({
    queryKey: ["admin-support"],
    queryFn: () => apiGet("/admin/support"),
  });

  const respondMut = useMutation({
    mutationFn: async (ticket: Ticket) => {
      const res = await fetch(`/api/admin/support/${ticket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("admin_token")}` },
        body: JSON.stringify(form),
      });
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-support"] }); setSelected(null); },
  });

  const filtered = data.filter(t =>
    t.subject.toLowerCase().includes(search.toLowerCase()) ||
    t.studentId.toLowerCase().includes(search.toLowerCase()) ||
    (t.category ?? "").toLowerCase().includes(search.toLowerCase())
  );

  function openTicket(t: Ticket) {
    setSelected(t);
    setForm({ status: t.status ?? "open", response: t.response ?? "", assignedTo: t.assignedTo ?? "" });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Support Tickets</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Student support requests and inquiries</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{data.filter(t => t.status === "open").length} open tickets</span>
          <input
            type="text" placeholder="Search tickets..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="border border-input rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 w-56"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading tickets...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">No tickets found</div>
      ) : (
        <div className="space-y-3">
          {filtered.map(t => (
            <div key={t.id} className="bg-white border border-border rounded-xl p-4 hover:border-primary/30 transition-colors cursor-pointer" onClick={() => openTicket(t)}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[t.status ?? "open"] ?? "bg-gray-100 text-gray-600"}`}>
                      {(t.status ?? "open").replace("-", " ").toUpperCase()}
                    </span>
                    {t.priority && (
                      <span className={`px-2 py-0.5 rounded text-xs ${PRIORITY_COLORS[t.priority] ?? ""}`}>
                        {t.priority.toUpperCase()}
                      </span>
                    )}
                    {t.category && <span className="text-xs text-muted-foreground border border-border rounded px-2 py-0.5">{t.category}</span>}
                  </div>
                  <h3 className="font-medium text-foreground truncate">{t.subject}</h3>
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{t.description}</p>
                  <div className="flex items-center gap-4 mt-2">
                    <span className="text-xs text-muted-foreground">Student: <strong>{t.studentId}</strong></span>
                    {t.studentEmail && <span className="text-xs text-muted-foreground">{t.studentEmail}</span>}
                    <span className="text-xs text-muted-foreground">{t.createdAt ? new Date(t.createdAt).toLocaleDateString() : "—"}</span>
                  </div>
                </div>
                <button className="text-xs text-primary hover:underline flex-shrink-0">Respond →</button>
              </div>
              {t.response && (
                <div className="mt-3 pt-3 border-t border-border">
                  <p className="text-xs text-muted-foreground">Response: <span className="text-foreground">{t.response}</span></p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Respond Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="font-semibold text-foreground">Respond to Ticket #{selected.id}</h2>
              <button onClick={() => setSelected(null)} className="text-muted-foreground hover:text-foreground text-xl">×</button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div className="bg-muted/40 rounded-lg p-4">
                <p className="text-sm font-medium text-foreground">{selected.subject}</p>
                <p className="text-sm text-muted-foreground mt-1">{selected.description}</p>
                <p className="text-xs text-muted-foreground mt-2">From: {selected.studentId} {selected.studentEmail ? `(${selected.studentEmail})` : ""}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Status</label>
                <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} className="w-full border border-input rounded-lg px-3 py-2 text-sm">
                  <option value="open">Open</option>
                  <option value="in-progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Assigned To</label>
                <input type="text" value={form.assignedTo} onChange={e => setForm(f => ({ ...f, assignedTo: e.target.value }))} placeholder="Staff member name..." className="w-full border border-input rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground block mb-1.5">Response</label>
                <textarea value={form.response} onChange={e => setForm(f => ({ ...f, response: e.target.value }))} rows={4} placeholder="Type your response to the student..." className="w-full border border-input rounded-lg px-3 py-2 text-sm resize-none" />
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-border">
              <button onClick={() => setSelected(null)} className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted">Cancel</button>
              <button onClick={() => respondMut.mutate(selected)} disabled={respondMut.isPending} className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50">
                {respondMut.isPending ? "Saving..." : "Save Response"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
