import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Megaphone } from "lucide-react";
import { cn } from "@/lib/utils";

interface Announcement {
  id: number;
  title: string;
  content: string;
  category: string | null;
  priority: string | null;
  isActive: boolean | null;
  publishedAt: string | null;
  expiresAt: string | null;
}

function priorityStyle(p: string | null) {
  if (p === "urgent") return "bg-red-100 text-red-700";
  if (p === "high") return "bg-orange-100 text-orange-700";
  if (p === "normal") return "bg-blue-100 text-blue-700";
  return "bg-muted text-muted-foreground";
}

export default function Announcements() {
  const { data: items = [], isLoading } = useQuery<Announcement[]>({
    queryKey: ["announcements"],
    queryFn: async () => {
      const res = await fetch("/api/announcements");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const active = items.filter((a) => a.isActive !== false);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Megaphone className="h-6 w-6 text-primary" /> Announcements
        </h1>
        <p className="text-muted-foreground mt-1">Latest news and notices from the university</p>
      </div>

      {isLoading && (
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      )}

      {!isLoading && active.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Megaphone className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>No announcements right now. Check back later.</p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {active.map((a) => (
          <Card key={a.id} className={cn("hover:shadow-md transition-shadow", a.priority === "urgent" ? "border-red-200" : "")}>
            <CardHeader className="pb-2 pt-4 px-5">
              <div className="flex items-start gap-3">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    {a.priority && (
                      <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-md uppercase tracking-wide", priorityStyle(a.priority))}>
                        {a.priority}
                      </span>
                    )}
                    {a.category && (
                      <Badge variant="outline" className="text-xs">{a.category}</Badge>
                    )}
                  </div>
                  <CardTitle className="text-base font-semibold">{a.title}</CardTitle>
                </div>
                {a.publishedAt && (
                  <p className="text-xs text-muted-foreground flex-shrink-0">
                    {new Date(a.publishedAt).toLocaleDateString("en-SA", { month: "short", day: "numeric" })}
                  </p>
                )}
              </div>
            </CardHeader>
            <CardContent className="px-5 pb-4">
              <p className="text-sm text-muted-foreground whitespace-pre-line">{a.content}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
