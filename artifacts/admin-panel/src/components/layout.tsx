import { useState } from "react";
import { useLocation } from "wouter";
import { clearToken } from "@/lib/api";
import {
  LayoutDashboard, CalendarDays, HelpCircle, Users, Building2,
  MapPin, BookOpen, Trophy, MessageSquare, Activity,
  LogOut, Menu, X, GraduationCap, ChevronRight,
  Megaphone, Library, Clock, Brain, HeadphonesIcon, UserSquare2
} from "lucide-react";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { label: "─── Content ───", divider: true },
  { href: "/announcements", label: "Announcements", icon: Megaphone },
  { href: "/events", label: "Events", icon: CalendarDays },
  { href: "/faqs", label: "FAQs", icon: HelpCircle },
  { href: "/calendar", label: "Academic Calendar", icon: BookOpen },
  { label: "─── People ───", divider: true },
  { href: "/faculty", label: "Faculty", icon: GraduationCap },
  { href: "/office-hours", label: "Office Hours", icon: Clock },
  { href: "/departments", label: "Departments", icon: Building2 },
  { label: "─── Campus ───", divider: true },
  { href: "/locations", label: "Locations", icon: MapPin },
  { href: "/clubs", label: "Clubs", icon: Trophy },
  { href: "/library", label: "Library", icon: Library },
  { label: "─── Students ───", divider: true },
  { href: "/students", label: "Student Profiles", icon: UserSquare2 },
  { href: "/support", label: "Support Tickets", icon: HeadphonesIcon },
  { label: "─── AI & Insights ───", divider: true },
  { href: "/rag", label: "AI Knowledge Base", icon: Brain },
  { href: "/feedback", label: "Feedback", icon: MessageSquare },
  { href: "/activity", label: "Student Activity", icon: Activity },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const displayName = localStorage.getItem("admin_display_name") ?? "Admin";

  function logout() {
    clearToken();
    window.location.href = "/admin-panel/login";
  }

  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const activePath = location === "/" ? "/" : location;
  const activeNav = NAV.filter(n => !n.divider).find(n => activePath === "/" ? n.href === "/" : activePath.startsWith(n.href!));

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`
        fixed top-0 left-0 h-full w-60 bg-white border-r border-border z-30 flex flex-col
        transition-transform duration-300
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        lg:relative lg:translate-x-0 lg:flex
      `}>
        <div className="flex items-center gap-3 px-4 py-4 border-b border-border">
          <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-sm flex-shrink-0">KFU</div>
          <div>
            <p className="font-semibold text-sm text-foreground leading-tight">Campus Admin</p>
            <p className="text-xs text-muted-foreground">Control Panel</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="ml-auto lg:hidden text-muted-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
          {NAV.map((item, i) => {
            if (item.divider) {
              return (
                <div key={i} className="pt-3 pb-1 px-2">
                  <p className="text-[10px] font-semibold text-muted-foreground/60 uppercase tracking-wider">{item.label?.replace(/─+\s*/g, "").replace(/\s*─+/g, "")}</p>
                </div>
              );
            }
            const { href, label, icon: Icon } = item as { href: string; label: string; icon: React.ElementType };
            const isActive = href === "/" ? activePath === "/" : activePath.startsWith(href);
            return (
              <a
                key={href}
                href={`${base}${href}`}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors group cursor-pointer ${
                  isActive
                    ? "bg-primary text-white shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                <span className="flex-1 truncate">{label}</span>
                {isActive && <ChevronRight className="h-3.5 w-3.5 opacity-70 flex-shrink-0" />}
              </a>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t border-border">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{displayName}</p>
              <p className="text-xs text-muted-foreground">Administrator</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 border-b border-border bg-white flex items-center px-4 gap-4 flex-shrink-0">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-muted-foreground hover:text-foreground">
            <Menu className="h-5 w-5" />
          </button>
          <h2 className="text-sm font-medium text-muted-foreground">{activeNav?.label ?? "Admin"}</h2>
          <div className="ml-auto flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-primary hover:underline"
            >
              View Student App →
            </a>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
