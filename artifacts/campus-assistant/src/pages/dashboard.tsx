import { useGetCampusStats, useListEvents } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { Calendar, Building2, HelpCircle, ArrowRight, MessageSquare, BookOpen, Clock, MapPin, User, CalendarDays } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

interface StudentCourse {
  id: number;
  courseName: string;
  instructor: string | null;
  courseHours: number | null;
  classDay: string | null;
  classTime: string | null;
  classroom: string | null;
}

function parseDays(classDay: string | null): string[] {
  if (!classDay) return [];
  try {
    const parsed = JSON.parse(classDay);
    if (Array.isArray(parsed)) return parsed.map((s: { day: string }) => s.day).filter(Boolean);
  } catch {
    // fallback: old CSV format
  }
  return classDay.split(",").map((d) => d.trim()).filter(Boolean);
}

function formatTime(t: string | null) {
  if (!t) return null;
  const [h, m] = t.split(":");
  const hour = parseInt(h, 10);
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? "PM" : "AM"}`;
}

const DAY_ORDER = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"];

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetCampusStats();
  const { data: events, isLoading: eventsLoading } = useListEvents();
  const { student } = useAuth();

  const { data: schedule = [], isLoading: scheduleLoading } = useQuery<StudentCourse[]>({
    queryKey: ["student-schedule", student?.studentId],
    queryFn: async () => {
      if (!student?.studentId) return [];
      const res = await fetch(`${API_BASE}/student-schedule/${student.studentId}`);
      if (!res.ok) throw new Error("Failed to fetch schedule");
      return res.json();
    },
    enabled: !!student?.studentId,
  });

  const todayName = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date().getDay()];
  const todayCourses = schedule
    .filter((c) => parseDays(c.classDay).includes(todayName))
    .sort((a, b) => (a.classTime ?? "").localeCompare(b.classTime ?? ""));

  const previewCourses = todayCourses.length > 0
    ? todayCourses.slice(0, 3)
    : schedule
        .slice()
        .sort((a, b) => {
          const aFirst = parseDays(a.classDay)[0] ?? "";
          const bFirst = parseDays(b.classDay)[0] ?? "";
          return DAY_ORDER.indexOf(aFirst) - DAY_ORDER.indexOf(bFirst);
        })
        .slice(0, 3);

  const recentEvents = events?.slice(0, 3) || [];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <section className="bg-primary text-primary-foreground rounded-xl p-8 md:p-12 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 -translate-y-1/4 translate-x-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
            {student ? `Welcome, ${student.name.split(" ")[0]}!` : "Welcome to Campus Companion"}
          </h1>
          <p className="text-primary-foreground/80 text-lg md:text-xl mb-8">
            Your smart portal for navigating campus life. Find resources, discover events, and ask the AI assistant for immediate help.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/chat" className="inline-flex h-10 items-center justify-center rounded-md bg-secondary px-6 font-medium text-secondary-foreground transition-colors hover:bg-secondary/90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 shadow" data-testid="btn-hero-chat">
              <MessageSquare className="mr-2 h-4 w-4" />
              Ask the Assistant
            </Link>
            <Link href="/events" className="inline-flex h-10 items-center justify-center rounded-md bg-primary-foreground/10 px-6 font-medium text-primary-foreground transition-colors hover:bg-primary-foreground/20 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border border-primary-foreground/20" data-testid="btn-hero-events">
              View Events
            </Link>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4 text-foreground tracking-tight">Campus at a Glance</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Upcoming Events</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-7 w-16" /> : (
                <div className="text-2xl font-bold" data-testid="stat-upcoming-events">{stats?.upcomingEvents || 0}</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Events</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-7 w-16" /> : (
                <div className="text-2xl font-bold" data-testid="stat-total-events">{stats?.totalEvents || 0}</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Departments</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-7 w-16" /> : (
                <div className="text-2xl font-bold" data-testid="stat-departments">{stats?.totalDepartments || 0}</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Knowledge Base</CardTitle>
              <HelpCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? <Skeleton className="h-7 w-16" /> : (
                <div className="text-2xl font-bold" data-testid="stat-faqs">{stats?.totalFaqs || 0} FAQs</div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-semibold text-foreground tracking-tight">My Schedule</h2>
            {todayCourses.length > 0 && (
              <Badge variant="secondary" className="ml-1 text-xs">Today</Badge>
            )}
          </div>
          <Link href="/my-schedule">
            <Button variant="outline" size="sm">
              {schedule.length === 0 ? "Add Courses" : "View Full Schedule"}
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        {scheduleLoading ? (
          <div className="grid gap-3 md:grid-cols-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
        ) : previewCourses.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground border border-dashed rounded-xl bg-muted/20">
            <BookOpen className="h-7 w-7 mx-auto mb-2 opacity-30" />
            <p className="font-medium text-sm">No courses added yet</p>
            <Link href="/my-schedule">
              <Button variant="link" size="sm" className="mt-1 h-auto p-0 text-primary text-sm">
                Go to My Schedule to add your courses
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {previewCourses.map((course) => (
              <Card key={course.id} className="flex flex-col hover:shadow-md transition-shadow border-l-4 border-l-primary/60">
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm font-semibold leading-tight line-clamp-2">
                    {course.courseName}
                  </CardTitle>
                  {parseDays(course.classDay).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {parseDays(course.classDay).map((d) => (
                        <Badge key={d} variant="outline" className="text-[10px] px-1.5 py-0">
                          {d.slice(0, 3)}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardHeader>
                <CardContent className="px-4 pb-4 pt-0 space-y-1.5">
                  {course.instructor && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <User className="h-3 w-3 shrink-0" />
                      <span className="truncate">{course.instructor}</span>
                    </div>
                  )}
                  {course.classTime && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3 shrink-0" />
                      <span>{formatTime(course.classTime)}</span>
                    </div>
                  )}
                  {course.classroom && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{course.classroom}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-foreground tracking-tight">Recently Added Events</h2>
          <Link href="/events" className="text-sm font-medium text-primary hover:underline flex items-center" data-testid="link-view-all-events">
            View all <ArrowRight className="ml-1 h-3 w-3" />
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {eventsLoading ? (
            Array(3).fill(0).map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-5 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-16 w-full" />
                </CardContent>
              </Card>
            ))
          ) : recentEvents.length === 0 ? (
            <div className="col-span-3 text-center py-8 text-muted-foreground bg-white border border-dashed rounded-lg">
              No recent events found.
            </div>
          ) : (
            recentEvents.map(event => (
              <Card key={event.id} className="flex flex-col h-full hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start mb-2">
                    {event.category && (
                      <Badge variant="secondary" className="mb-2 bg-secondary/10 text-secondary-foreground hover:bg-secondary/20 font-normal">
                        {event.category}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-lg line-clamp-1">{event.title}</CardTitle>
                  <CardDescription className="flex items-center gap-1.5 text-xs">
                    <Calendar className="h-3 w-3" />
                    {event.eventDate ? new Date(event.eventDate).toLocaleDateString() : 'TBD'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {event.description || 'No description available.'}
                  </p>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
