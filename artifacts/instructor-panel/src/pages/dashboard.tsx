import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileQuestion, ClipboardList, CalendarCheck, AlertCircle } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

interface Stats { quizzes: number; assignments: number; sessions: number; pendingGrading: number }

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["instructor-stats"],
    queryFn: () => api<Stats>("/instructor/stats"),
  });

  const cards = [
    { label: "Quizzes", value: data?.quizzes ?? 0, icon: FileQuestion, color: "bg-blue-500" },
    { label: "Assignments", value: data?.assignments ?? 0, icon: ClipboardList, color: "bg-purple-500" },
    { label: "Attendance Sessions", value: data?.sessions ?? 0, icon: CalendarCheck, color: "bg-emerald-500" },
    { label: "Pending Grading", value: data?.pendingGrading ?? 0, icon: AlertCircle, color: "bg-amber-500" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
        <p className="text-slate-500 mt-1">Here is an overview of your teaching activity.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-slate-600">{c.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-3xl font-bold text-slate-900">
                    {isLoading ? "..." : c.value}
                  </div>
                  <div className={`w-10 h-10 rounded-lg ${c.color} text-white flex items-center justify-center`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Quick guide</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-slate-600 space-y-2">
          <p>• Use <b>Quizzes</b> to build multi-question assessments, set time limits, and assign them to specific students. Multiple-choice and true/false questions are auto-graded.</p>
          <p>• Use <b>Assignments</b> to give written/coursework tasks to selected students and grade their submissions.</p>
          <p>• Use <b>Attendance</b> to create class sessions and mark each student as present, absent, late, or excused.</p>
        </CardContent>
      </Card>
    </div>
  );
}
