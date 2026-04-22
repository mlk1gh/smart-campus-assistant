import { useState } from "react";
import { useListEvents, getListEventsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Search, ExternalLink, CalendarPlus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const CATEGORIES = ["All", "Academic", "Career", "Social", "Ceremony"];

const KFU_EVENTS_URL = "https://www.kfu.edu.sa/en/Pages/News.aspx";

function buildGoogleCalendarUrl(event: {
  title: string;
  eventDate?: string | null;
  description?: string | null;
  location?: string | null;
}) {
  const fmt = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  let dates = "";
  if (event.eventDate) {
    const start = new Date(event.eventDate);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000); // +2 hours
    dates = `${fmt(start)}/${fmt(end)}`;
  }

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    ...(dates && { dates }),
    ...(event.description && { details: event.description }),
    ...(event.location && { location: event.location }),
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

const CATEGORY_COLORS: Record<string, string> = {
  Academic:  "bg-blue-100 text-blue-800",
  Career:    "bg-green-100 text-green-800",
  Social:    "bg-purple-100 text-purple-800",
  Ceremony:  "bg-amber-100 text-amber-800",
  default:   "bg-gray-100 text-gray-800",
};

export default function Events() {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [search, setSearch] = useState("");

  const params = selectedCategory !== "All" ? { category: selectedCategory } : {};
  const { data: events = [], isLoading } = useListEvents(params, {
    query: { queryKey: getListEventsQueryKey(params) },
  });

  const filteredEvents = events.filter(
    e =>
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      (e.description && e.description.toLowerCase().includes(search.toLowerCase()))
  );

  const now = new Date();
  const upcoming = filteredEvents.filter(e => !e.eventDate || new Date(e.eventDate) >= now);
  const past = filteredEvents.filter(e => e.eventDate && new Date(e.eventDate) < now);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Campus Events</h1>
          <p className="text-muted-foreground mt-1">Discover what's happening around campus.</p>
        </div>
        <a
          href={KFU_EVENTS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors self-start sm:self-auto"
        >
          <ExternalLink className="h-4 w-4" />
          View on KFU Website
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between bg-card p-4 rounded-lg border border-border shadow-sm">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map(cat => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
              className={selectedCategory === cat ? "bg-primary text-primary-foreground" : "bg-background"}
              data-testid={`btn-filter-${cat.toLowerCase()}`}
            >
              {cat}
            </Button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search events..."
            className="pl-9 bg-background"
            value={search}
            onChange={e => setSearch(e.target.value)}
            data-testid="input-search-events"
          />
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array(6).fill(0).map((_, i) => (
            <Card key={i} className="flex flex-col">
              <CardHeader>
                <Skeleton className="h-5 w-20 mb-2" />
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent><Skeleton className="h-20 w-full" /></CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && filteredEvents.length === 0 && (
        <div className="text-center py-20 bg-card rounded-lg border border-dashed">
          <Calendar className="mx-auto h-10 w-10 text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-lg font-medium text-foreground">No events found</h3>
          <p className="text-muted-foreground mt-1">Try adjusting your filters or search term.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-4">
            <Button variant="link" onClick={() => { setSelectedCategory("All"); setSearch(""); }} className="text-secondary" data-testid="btn-clear-filters">
              Clear filters
            </Button>
            <a href={KFU_EVENTS_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-1.5 text-sm text-primary hover:underline">
              <ExternalLink className="h-3.5 w-3.5" /> Browse KFU website for events
            </a>
          </div>
        </div>
      )}

      {/* Upcoming Events */}
      {!isLoading && upcoming.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500 inline-block" />
            Upcoming Events <span className="text-sm font-normal text-muted-foreground">({upcoming.length})</span>
          </h2>
          <EventGrid events={upcoming} />
        </section>
      )}

      {/* Past Events */}
      {!isLoading && past.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-muted-foreground">
            <span className="w-2 h-2 rounded-full bg-gray-400 inline-block" />
            Past Events <span className="text-sm font-normal">({past.length})</span>
          </h2>
          <EventGrid events={past} isPast />
        </section>
      )}
    </div>
  );
}

function EventGrid({ events, isPast = false }: { events: ReturnType<typeof useListEvents>["data"]; isPast?: boolean }) {
  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {(events ?? []).map(event => {
        const catColor = CATEGORY_COLORS[event.category ?? ""] ?? CATEGORY_COLORS.default;
        const gcalUrl = buildGoogleCalendarUrl({
          title: event.title,
          eventDate: event.eventDate,
          description: event.description,
          location: event.location,
        });

        return (
          <Card
            key={event.id}
            className={`flex flex-col hover:shadow-md transition-shadow group overflow-hidden bg-card ${isPast ? "opacity-75" : ""}`}
          >
            {/* Color stripe */}
            <div className={`h-1.5 w-full ${isPast ? "bg-gray-300" : "bg-secondary"} group-hover:opacity-80 transition-opacity`} />

            <CardHeader className="pb-3">
              <div className="flex justify-between items-start mb-2">
                <Badge className={`${catColor} border-0 text-xs font-normal`}>
                  {event.category || "Event"}
                </Badge>
                {isPast && <Badge variant="outline" className="text-xs text-muted-foreground">Past</Badge>}
              </div>
              <CardTitle className="text-base leading-snug line-clamp-2">{event.title}</CardTitle>
              <div className="space-y-1.5 mt-3">
                <div className="flex items-center text-sm text-muted-foreground">
                  <Calendar className="mr-2 h-3.5 w-3.5 shrink-0 text-primary/60" />
                  {event.eventDate
                    ? new Date(event.eventDate).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" })
                    : "Date TBD"}
                </div>
                {event.location && (
                  <div className="flex items-center text-sm text-muted-foreground">
                    <MapPin className="mr-2 h-3.5 w-3.5 shrink-0 text-primary/60" />
                    <span className="truncate">{event.location}</span>
                  </div>
                )}
                {event.organizer && (
                  <p className="text-xs text-muted-foreground pl-[1.375rem]">By {event.organizer}</p>
                )}
              </div>
            </CardHeader>

            <CardContent className="flex-1 pb-3">
              {event.description && (
                <p className="text-sm text-foreground/80 line-clamp-3">{event.description}</p>
              )}
            </CardContent>

            {/* Action buttons */}
            <div className="px-6 pb-4 pt-2 border-t border-border/50 flex gap-2">
              <a
                href={gcalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md text-xs font-medium transition-colors"
                title="Add to Google Calendar"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Add to Google Calendar
              </a>
              <a
                href={KFU_EVENTS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 px-3 py-2 bg-muted hover:bg-muted/80 text-muted-foreground rounded-md text-xs font-medium transition-colors"
                title="View on KFU website"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                KFU Site
              </a>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
