import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Plus, Trash2, Clock, MapPin, User, CalendarDays, X, GraduationCap } from "lucide-react";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"];

const HOURS_CONFIG: Record<number, { daysRequired: number; description: string }> = {
  2: { daysRequired: 1, description: "1 class day per week" },
  3: { daysRequired: 2, description: "2 class days per week" },
  4: { daysRequired: 3, description: "3 class days per week" },
};

interface DaySlot {
  day: string;
  time: string;
}

interface StudentCourse {
  id: number;
  studentId: string;
  courseName: string;
  instructor: string | null;
  courseHours: number | null;
  classDay: string | null;
  classTime: string | null;
  classroom: string | null;
  createdAt: string | null;
}

/** Parse classDay — supports both new JSON format and old CSV fallback */
function parseDaySlots(classDay: string | null): DaySlot[] {
  if (!classDay) return [];
  try {
    const parsed = JSON.parse(classDay);
    if (Array.isArray(parsed)) return parsed as DaySlot[];
  } catch {
    // fallback: old comma-separated days with no time
    return classDay.split(",").map((d) => ({ day: d.trim(), time: "" })).filter((s) => s.day);
  }
  return [];
}

function formatTime(t: string) {
  if (!t) return null;
  const [h, m] = t.split(":");
  const hour = parseInt(h, 10);
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? "PM" : "AM"}`;
}

interface FormState {
  courseName: string;
  instructor: string;
  courseHours: "" | "2" | "3" | "4";
  slots: DaySlot[];
  classroom: string;
}

const defaultForm: FormState = {
  courseName: "",
  instructor: "",
  courseHours: "",
  slots: [],
  classroom: "",
};

function makeSlots(count: number): DaySlot[] {
  return Array.from({ length: count }, () => ({ day: "", time: "" }));
}

export default function MySchedule() {
  const { student } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(defaultForm);
  const [formError, setFormError] = useState("");

  const { data: schedule = [], isLoading } = useQuery<StudentCourse[]>({
    queryKey: ["student-schedule", student?.studentId],
    queryFn: async () => {
      if (!student?.studentId) return [];
      const res = await fetch(`${API_BASE}/student-schedule/${student.studentId}`);
      if (!res.ok) throw new Error("Failed to fetch schedule");
      return res.json();
    },
    enabled: !!student?.studentId,
  });

  const addCourse = useMutation({
    mutationFn: async (data: FormState) => {
      const hours = parseInt(data.courseHours as string, 10);
      const res = await fetch(`${API_BASE}/student-schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: student?.studentId,
          courseName: data.courseName,
          instructor: data.instructor || null,
          courseHours: hours || null,
          classDay: data.slots.length > 0 ? JSON.stringify(data.slots) : null,
          classTime: null,
          classroom: data.classroom || null,
        }),
      });
      if (!res.ok) throw new Error("Failed to add course");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["student-schedule", student?.studentId] });
      setForm(defaultForm);
      setShowForm(false);
      setFormError("");
    },
    onError: () => setFormError("Failed to add course. Please try again."),
  });

  const deleteCourse = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`${API_BASE}/student-schedule/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete course");
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["student-schedule", student?.studentId] }),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!form.courseName.trim()) { setFormError("Course name is required."); return; }
    if (!form.courseHours) { setFormError("Please select course hours."); return; }
    const hours = parseInt(form.courseHours, 10);
    const required = HOURS_CONFIG[hours]?.daysRequired ?? 1;
    const unfilledDay = form.slots.slice(0, required).some((s) => !s.day);
    if (unfilledDay) {
      setFormError(`Please select a day for all ${required} class session${required > 1 ? "s" : ""}.`);
      return;
    }
    addCourse.mutate(form);
  };

  const updateSlot = (index: number, field: keyof DaySlot, value: string) => {
    setForm((f) => {
      const slots = [...f.slots];
      slots[index] = { ...slots[index], [field]: value };
      return { ...f, slots };
    });
  };

  const selectedHours = form.courseHours ? parseInt(form.courseHours, 10) : null;
  const daysRequired = selectedHours ? HOURS_CONFIG[selectedHours]?.daysRequired ?? 0 : 0;

  // Group courses by each day they appear on
  const coursesByDay = DAYS.reduce<Record<string, StudentCourse[]>>((acc, day) => {
    acc[day] = schedule.filter((c) => parseDaySlots(c.classDay).some((s) => s.day === day));
    return acc;
  }, {});
  const unscheduled = schedule.filter((c) => parseDaySlots(c.classDay).length === 0);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Schedule</h1>
          <p className="text-muted-foreground mt-1">Manage your personal weekly course timetable.</p>
        </div>
        <Button onClick={() => { setShowForm((v) => !v); setFormError(""); setForm(defaultForm); }}>
          {showForm ? <><X className="mr-2 h-4 w-4" /> Cancel</> : <><Plus className="mr-2 h-4 w-4" /> Add Course</>}
        </Button>
      </div>

      {showForm && (
        <Card className="border-primary/20 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" />
              Add a New Course
            </CardTitle>
            <CardDescription>
              Start by selecting course hours — this sets how many class days you need to schedule.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Step 1: Course Hours */}
              <div className="space-y-2">
                <Label className="text-sm font-semibold">
                  Step 1 — Course Hours <span className="text-destructive">*</span>
                </Label>
                <p className="text-xs text-muted-foreground">
                  Each credit hour = 1 class session per week.
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {Object.entries(HOURS_CONFIG).map(([h, cfg]) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          courseHours: h as "2" | "3" | "4",
                          slots: makeSlots(cfg.daysRequired),
                        }))
                      }
                      className={`rounded-lg border-2 p-3 text-left transition-all ${
                        form.courseHours === h
                          ? "border-primary bg-primary/10"
                          : "border-border hover:border-primary/40 hover:bg-muted/50"
                      }`}
                    >
                      <div className="text-lg font-bold">{h} hrs</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{cfg.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Course Name and Instructor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="courseName">
                    Course Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="courseName"
                    placeholder="e.g. Introduction to Computer Science"
                    value={form.courseName}
                    onChange={(e) => setForm((f) => ({ ...f, courseName: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="instructor">Instructor Name</Label>
                  <Input
                    id="instructor"
                    placeholder="e.g. Dr. Ahmed Al-Harbi"
                    value={form.instructor}
                    onChange={(e) => setForm((f) => ({ ...f, instructor: e.target.value }))}
                  />
                </div>
              </div>

              {/* Step 3: Day + Time slots (shown after hours selected) */}
              {selectedHours && daysRequired > 0 && (
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-primary" />
                    <p className="text-sm font-semibold text-primary">
                      Step 3 — Class Days &amp; Times
                    </p>
                    <span className="text-xs text-muted-foreground">
                      ({daysRequired} session{daysRequired > 1 ? "s" : ""} required — any day allowed)
                    </span>
                  </div>

                  <div className="space-y-3">
                    {form.slots.map((slot, i) => (
                      <div key={i} className="grid grid-cols-2 gap-3 p-3 bg-background rounded-lg border border-border">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium text-muted-foreground">
                            Session {i + 1} — Day <span className="text-destructive">*</span>
                          </Label>
                          <Select
                            value={slot.day}
                            onValueChange={(v) => updateSlot(i, "day", v)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Choose day" />
                            </SelectTrigger>
                            <SelectContent>
                              {DAYS.map((d) => (
                                <SelectItem key={d} value={d}>{d}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium text-muted-foreground">
                            Session {i + 1} — Time
                          </Label>
                          <Input
                            type="time"
                            value={slot.time}
                            onChange={(e) => updateSlot(i, "time", e.target.value)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Classroom */}
              <div className="space-y-1.5 max-w-sm">
                <Label htmlFor="classroom">Classroom / Location</Label>
                <Input
                  id="classroom"
                  placeholder="e.g. Building 5, Room 203"
                  value={form.classroom}
                  onChange={(e) => setForm((f) => ({ ...f, classroom: e.target.value }))}
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                {formError && <p className="text-sm text-destructive flex-1">{formError}</p>}
                <Button type="submit" disabled={addCourse.isPending} className="ml-auto">
                  {addCourse.isPending ? "Adding..." : "Add Course"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : schedule.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border border-dashed rounded-xl bg-muted/20">
          <BookOpen className="h-10 w-10 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium">Your schedule is empty</p>
          <p className="text-sm mt-1 max-w-xs mx-auto">
            Click <strong>Add Course</strong> above to start building your weekly timetable.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {DAYS.map((day) => {
            const dayCourses = coursesByDay[day];
            if (dayCourses.length === 0) return null;
            return (
              <div key={day}>
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-primary bg-primary/10 px-3 py-1 rounded-full">
                    {day}
                  </span>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs text-muted-foreground">
                    {dayCourses.length} course{dayCourses.length !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {dayCourses
                    .sort((a, b) => {
                      const aTime = parseDaySlots(a.classDay).find((s) => s.day === day)?.time ?? "";
                      const bTime = parseDaySlots(b.classDay).find((s) => s.day === day)?.time ?? "";
                      return aTime.localeCompare(bTime);
                    })
                    .map((course) => (
                      <CourseCard
                        key={`${day}-${course.id}`}
                        course={course}
                        highlightDay={day}
                        onDelete={() => deleteCourse.mutate(course.id)}
                        deleting={deleteCourse.isPending}
                      />
                    ))}
                </div>
              </div>
            );
          })}

          {unscheduled.length > 0 && (
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground bg-muted px-3 py-1 rounded-full">
                  No Day Assigned
                </span>
                <div className="flex-1 h-px bg-border" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {unscheduled.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    highlightDay={null}
                    onDelete={() => deleteCourse.mutate(course.id)}
                    deleting={deleteCourse.isPending}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {schedule.length > 0 && (
        <div className="text-center pt-4 text-sm text-muted-foreground">
          {schedule.length} course{schedule.length !== 1 ? "s" : ""} in your schedule.
        </div>
      )}
    </div>
  );
}

function CourseCard({
  course,
  highlightDay,
  onDelete,
  deleting,
}: {
  course: StudentCourse;
  highlightDay: string | null;
  onDelete: () => void;
  deleting: boolean;
}) {
  const slots = parseDaySlots(course.classDay);
  // In a day-grouped view, show the matching session's time first; otherwise show all
  const sortedSlots = highlightDay
    ? [...slots].sort((a, b) => (a.day === highlightDay ? -1 : b.day === highlightDay ? 1 : 0))
    : slots;

  return (
    <Card className="flex flex-col hover:shadow-md transition-shadow border-l-4 border-l-primary/60">
      <CardHeader className="pb-2 pt-4 px-4">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-sm font-semibold leading-tight line-clamp-2 flex-1">
            {course.courseName}
          </CardTitle>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            onClick={onDelete}
            disabled={deleting}
            title="Remove course"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
        {course.courseHours && (
          <Badge variant="secondary" className="w-fit text-xs mt-1">
            {course.courseHours} hrs / week
          </Badge>
        )}
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-0 space-y-1.5">
        {course.instructor && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <User className="h-3 w-3 shrink-0" />
            <span className="truncate">{course.instructor}</span>
          </div>
        )}
        {sortedSlots.length > 0 && (
          <div className="space-y-1 mt-1">
            {sortedSlots.map((slot, i) => (
              <div
                key={i}
                className={`flex items-center gap-2 text-xs rounded px-1.5 py-1 ${
                  highlightDay && slot.day === highlightDay
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground"
                }`}
              >
                <CalendarDays className="h-3 w-3 shrink-0" />
                <span>{slot.day}</span>
                {slot.time && (
                  <>
                    <Clock className="h-3 w-3 shrink-0 ml-1" />
                    <span>{formatTime(slot.time)}</span>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
        {course.classroom && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{course.classroom}</span>
          </div>
        )}
        {!course.instructor && slots.length === 0 && !course.classroom && (
          <p className="text-xs text-muted-foreground italic">No details added</p>
        )}
      </CardContent>
    </Card>
  );
}
