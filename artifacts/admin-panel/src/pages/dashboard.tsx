import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import {
  Calendar, HelpCircle, Users, Building2, MapPin, BookOpen, Trophy,
  MessageSquare, Activity, TrendingUp, Megaphone, Library,
  Clock, Brain, HeadphonesIcon, UserSquare2
} from "lucide-react";

type Stats = {
  events: number; upcomingEvents: number; faqs: number; faculty: number;
  departments: number; locations: number; clubs: number; feedback: number;
  tasks: number; chatSessions: number; avgRating: string;
  announcements: number; library: number; officeHours: number;
  ragDocs: number; support: number; openTickets: number; students: number;
};

const CARDS = [
  { key: "announcements" as const, label: "Announcements", icon: Megaphone, color: "bg-rose-500" },
  { key: "events" as const, label: "Events", sub: "upcomingEvents", subLabel: "upcoming", icon: Calendar, color: "bg-blue-500" },
  { key: "faqs" as const, label: "FAQs", icon: HelpCircle, color: "bg-purple-500" },
  { key: "faculty" as const, label: "Faculty Members", icon: Users, color: "bg-green-500" },
  { key: "officeHours" as const, label: "Office Hours", icon: Clock, color: "bg-amber-500" },
  { key: "departments" as const, label: "Departments", icon: Building2, color: "bg-orange-500" },
  { key: "locations" as const, label: "Locations", icon: MapPin, color: "bg-teal-500" },
  { key: "clubs" as const, label: "Student Clubs", icon: Trophy, color: "bg-yellow-500" },
  { key: "library" as const, label: "Library Resources", icon: Library, color: "bg-cyan-600" },
  { key: "students" as const, label: "Student Profiles", icon: UserSquare2, color: "bg-sky-500" },
  { key: "support" as const, label: "Support Tickets", sub: "openTickets", subLabel: "open", icon: HeadphonesIcon, color: "bg-red-500" },
  { key: "ragDocs" as const, label: "AI Documents", icon: Brain, color: "bg-violet-500" },
  { key: "feedback" as const, label: "Feedback", sub: "avgRating", subLabel: "avg rating", icon: MessageSquare, color: "bg-pink-500" },
  { key: "tasks" as const, label: "Student Tasks", icon: Activity, color: "bg-indigo-500" },
  { key: "chatSessions" as const, label: "Chat Sessions", icon: TrendingUp, color: "bg-emerald-500" },
];

const QUICK_ACTIONS = [
  { href: "/announcements", label: "New Announcement", icon: Megaphone },
  { href: "/events", label: "Add Event", icon: Calendar },
  { href: "/faqs", label: "Add FAQ", icon: HelpCircle },
  { href: "/students", label: "Add Student", icon: UserSquare2 },
  { href: "/library", label: "Add Book", icon: Library },
  { href: "/rag", label: "Add AI Document", icon: Brain },
  { href: "/office-hours", label: "Add Office Hours", icon: Clock },
  { href: "/support", label: "View Tickets", icon: HeadphonesIcon },
];

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<Stats>({
    queryKey: ["admin-stats"],
    queryFn: () => apiGet("/admin/stats"),
  });

  const base = import.meta.env.BASE_URL.replace(/\/$/, "");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Overview of all campus data</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {CARDS.map(card => {
          const value = stats?.[card.key];
          const Icon = card.icon;
          return (
            <div key={card.key} className="bg-white rounded-xl border border-border p-4 flex flex-col gap-3 hover:shadow-sm transition-shadow">
              <div className={`w-9 h-9 rounded-lg ${card.color} flex items-center justify-center`}>
                <Icon className="h-4 w-4 text-white" />
              </div>
              <div>
                {isLoading ? (
                  <div className="h-7 w-16 bg-muted rounded animate-pulse mb-1" />
                ) : (
                  <p className="text-2xl font-bold text-foreground">{value}</p>
                )}
                <p className="text-xs text-muted-foreground">{card.label}</p>
                {"sub" in card && card.sub && stats && (
                  <p className="text-xs text-primary mt-0.5">
                    {stats[card.sub as keyof Stats]} {card.subLabel}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-border rounded-xl p-5">
        <h2 className="font-semibold text-foreground mb-1">Quick Actions</h2>
        <p className="text-sm text-muted-foreground mb-4">Jump to any management section</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {QUICK_ACTIONS.map(({ href, label, icon: Icon }) => (
            <a
              key={href}
              href={`${base}${href}`}
              className="flex items-center gap-2 px-4 py-3 bg-muted rounded-lg text-sm font-medium text-foreground hover:bg-primary/10 hover:text-primary transition-colors"
            >
              <Icon className="h-4 w-4" />
              {label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
