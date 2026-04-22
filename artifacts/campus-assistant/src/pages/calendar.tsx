import { useState } from "react";
import { useListCalendarEvents } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays, ChevronRight, CalendarPlus, ExternalLink } from "lucide-react";

const CATEGORY_COLORS: Record<string, string> = {
  semester:     "bg-blue-100 text-blue-800 border-blue-200",
  registration: "bg-green-100 text-green-800 border-green-200",
  exam:         "bg-red-100 text-red-800 border-red-200",
  holiday:      "bg-purple-100 text-purple-800 border-purple-200",
  deadline:     "bg-orange-100 text-orange-800 border-orange-200",
  other:        "bg-gray-100 text-gray-800 border-gray-200",
};

const CATEGORY_EMOJI: Record<string, string> = {
  semester:     "📘",
  registration: "📝",
  exam:         "📋",
  holiday:      "🌙",
  deadline:     "⚠️",
  other:        "📌",
};

const CATEGORIES = ["All", "semester", "registration", "exam", "holiday", "deadline", "other"];

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-GB", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    calendar: "gregory",
  } as Intl.DateTimeFormatOptions);
}

function toGoogleDate(dateStr: string) {
  // Format: YYYYMMDD for all-day events
  return dateStr.slice(0, 10).replace(/-/g, "");
}

function buildGoogleCalendarUrl(event: {
  title: string;
  description?: string | null;
  startDate: string;
  endDate?: string | null;
}) {
  const start = toGoogleDate(event.startDate);
  // Google Calendar end date is exclusive for all-day events, so add 1 day
  let endDateObj = event.endDate ? new Date(event.endDate) : new Date(event.startDate);
  endDateObj.setDate(endDateObj.getDate() + 1);
  const end = endDateObj.toISOString().slice(0, 10).replace(/-/g, "");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${start}/${end}`,
    details: event.description ?? "",
    location: "King Faisal University, Al-Ahsa, Saudi Arabia",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export default function AcademicCalendar() {
  const [selectedCategory, setSelectedCategory] = useState("All");

  const { data: events = [], isLoading } = useListCalendarEvents(
    selectedCategory !== "All" ? { category: selectedCategory } : {}
  );

  const now = new Date();
  const upcoming = events.filter((e) => new Date(e.startDate) >= now);
  const past = events.filter((e) => new Date(e.startDate) < now);

  const renderEventCard = (event: typeof events[0]) => {
    const colorClass = CATEGORY_COLORS[event.category ?? "other"] ?? CATEGORY_COLORS.other;
    const emoji = CATEGORY_EMOJI[event.category ?? "other"] ?? "📌";
    const isPast = new Date(event.startDate) < now;
    const googleUrl = buildGoogleCalendarUrl(event);

    return (
      <Card key={event.id} className={`p-4 hover:shadow-sm transition-shadow ${isPast ? "opacity-55" : ""}`}>
        <div className="flex gap-4">
          {/* Date box */}
          <div className="flex-shrink-0 flex flex-col items-center justify-center w-14 h-14 rounded-xl bg-primary/10 text-primary">
            <span className="text-lg font-bold leading-none">
              {new Date(event.startDate).getDate()}
            </span>
            <span className="text-xs font-medium uppercase">
              {new Date(event.startDate).toLocaleString("en-GB", { month: "short" })}
            </span>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <h3 className="font-semibold text-sm leading-snug">
                {emoji} {event.title}
              </h3>
              {event.category && (
                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium capitalize shrink-0 ${colorClass}`}>
                  {event.category}
                </span>
              )}
            </div>

            {event.description && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{event.description}</p>
            )}

            <div className="flex items-center justify-between mt-2 flex-wrap gap-2">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays className="h-3 w-3" />
                <span>{formatDate(event.startDate)}</span>
                {event.endDate && event.endDate !== event.startDate && (
                  <>
                    <ChevronRight className="h-3 w-3" />
                    <span>{formatDate(event.endDate)}</span>
                  </>
                )}
              </div>

              {/* Add to Google Calendar */}
              <Button
                size="sm"
                variant="outline"
                className="h-6 text-xs px-2 gap-1 text-blue-600 border-blue-200 hover:bg-blue-50"
                asChild
              >
                <a href={googleUrl} target="_blank" rel="noopener noreferrer">
                  <CalendarPlus className="h-3 w-3" />
                  Add to Google Calendar
                </a>
              </Button>
            </div>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Academic Calendar</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Official KFU academic schedule — Academic Year 1447H (2025–2026).
          </p>
        </div>
        <Button variant="outline" size="sm" className="gap-2 text-blue-600 border-blue-200 hover:bg-blue-50" asChild>
          <a
            href="https://www.kfu.edu.sa/en/Deans/AdmissionRecordsDeanship/Pages/academiScedule1.aspx"
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink className="h-4 w-4" />
            KFU Official Calendar
          </a>
        </Button>
      </div>

      {/* Category filters */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <Badge
            key={cat}
            variant={selectedCategory === cat ? "default" : "outline"}
            className="cursor-pointer capitalize"
            onClick={() => setSelectedCategory(cat)}
            data-testid={`filter-${cat.toLowerCase()}`}
          >
            {CATEGORY_EMOJI[cat] ?? ""} {cat}
          </Badge>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array(5).fill(0).map((_, i) => (
            <Card key={i} className="flex gap-4 p-4">
              <Skeleton className="h-14 w-14 rounded-xl shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-5 w-36" />
              </div>
            </Card>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground bg-white border border-dashed rounded-lg">
          <CalendarDays className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="font-medium">No calendar events found</p>
          <p className="text-sm">Check back later for upcoming dates.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {upcoming.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Upcoming ({upcoming.length})
              </h2>
              <div className="space-y-2">{upcoming.map(renderEventCard)}</div>
            </section>
          )}
          {past.length > 0 && (
            <section>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Past ({past.length})
              </h2>
              <div className="space-y-2">{past.map(renderEventCard)}</div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
