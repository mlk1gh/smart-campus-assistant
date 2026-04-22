import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  GraduationCap, LayoutDashboard, MessageSquare, Calendar, Building2,
  HelpCircle, CalendarDays, MapPin, Star, LogOut, ClipboardList,
  CheckSquare, Calculator, Trophy, Users, Pencil, BookOpen,
  BookMarked, Megaphone, HeadphonesIcon, FileQuestion
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location, navigate] = useLocation();
  const { student, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navGroups = [
    {
      label: "General",
      items: [
        { name: "Home", href: "/", icon: LayoutDashboard },
        { name: "Chatbot", href: "/chat", icon: MessageSquare },
        { name: "Announcements", href: "/announcements", icon: Megaphone },
        { name: "FAQs", href: "/faqs", icon: HelpCircle },
      ],
    },
    {
      label: "Academics",
      items: [
        { name: "My Schedule", href: "/my-schedule", icon: ClipboardList },
        { name: "Assignments", href: "/assignments", icon: BookMarked },
        { name: "My Quizzes", href: "/quizzes", icon: FileQuestion },
        { name: "GPA Calculator", href: "/gpa-calculator", icon: Calculator },
      ],
    },
    {
      label: "Campus Life",
      items: [
        { name: "Events", href: "/events", icon: Calendar },
        { name: "Clubs", href: "/clubs", icon: Trophy },
        { name: "Faculty Directory", href: "/faculty", icon: Users },
        { name: "Departments", href: "/departments", icon: Building2 },
        { name: "Library", href: "/library", icon: BookOpen },
        { name: "Campus Locations", href: "/locations", icon: MapPin },
        { name: "Academic Calendar", href: "/calendar", icon: CalendarDays },
      ],
    },
    {
      label: "Personal",
      items: [
        { name: "Tasks", href: "/tasks", icon: CheckSquare },
        { name: "Notes", href: "/notes", icon: Pencil },
        { name: "Support", href: "/support", icon: HeadphonesIcon },
        { name: "Feedback", href: "/feedback", icon: Star },
      ],
    },
  ];

  return (
    <div className="flex min-h-[100dvh] w-full bg-background text-foreground flex-col md:flex-row">
      <aside className="w-full md:w-64 border-r border-border bg-card flex-shrink-0">
        <div className="h-full flex flex-col">
          <div className="flex h-16 items-center px-6 border-b border-border">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg text-primary">
              <GraduationCap className="h-6 w-6 text-secondary" />
              <span>Campus Companion</span>
            </Link>
          </div>

          <nav className="flex-1 overflow-y-auto py-3">
            {navGroups.map((group) => (
              <div key={group.label} className="mb-3">
                <p className="px-5 mb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
                  {group.label}
                </p>
                <ul className="space-y-0.5 px-3">
                  {group.items.map((item) => (
                    <li key={item.name}>
                      <Link
                        href={item.href}
                        className={cn(
                          "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                          location === item.href
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <item.icon className={cn("h-4 w-4 flex-shrink-0", location === item.href ? "text-primary-foreground" : "text-muted-foreground")} />
                        {item.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          {student && (
            <div className="border-t border-border p-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold flex-shrink-0">
                  {student.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{student.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{student.studentId}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-h-0 bg-muted/30">
        <div className="flex-1 overflow-auto p-4 md:p-8">
          <div className="mx-auto max-w-6xl w-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
