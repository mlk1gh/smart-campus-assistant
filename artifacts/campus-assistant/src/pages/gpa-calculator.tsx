import { useState } from "react";
import { Calculator, Plus, Trash2, TrendingUp, BookOpen, Award, History, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const GRADE_POINTS: Record<string, number> = {
  "A+": 5.0,
  A: 4.75,
  "B+": 4.5,
  B: 4.0,
  "C+": 3.5,
  C: 3.0,
  "D+": 2.5,
  D: 2.0,
  F: 0.0,
};

const GRADES = ["A+", "A", "B+", "B", "C+", "C", "D+", "D", "F"];
const CREDIT_OPTIONS = [2, 3, 4];

interface Course {
  id: number;
  name: string;
  credits: number;
  grade: string;
}

function getGPAClass(gpa: number): { label: string; color: string; bg: string; bar: string } {
  if (gpa >= 4.75) return { label: "Excellent", color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", bar: "bg-emerald-500" };
  if (gpa >= 3.75) return { label: "Very Good", color: "text-blue-700", bg: "bg-blue-50 border-blue-200", bar: "bg-blue-500" };
  if (gpa >= 2.75) return { label: "Good", color: "text-yellow-700", bg: "bg-yellow-50 border-yellow-200", bar: "bg-yellow-500" };
  if (gpa >= 2.0) return { label: "Pass", color: "text-orange-700", bg: "bg-orange-50 border-orange-200", bar: "bg-orange-500" };
  return { label: "Fail", color: "text-red-700", bg: "bg-red-50 border-red-200", bar: "bg-red-500" };
}

let nextId = 1;

export default function GPACalculator() {
  const { toast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [form, setForm] = useState({ name: "", credits: 3, grade: "A" });
  const [prevGPA, setPrevGPA] = useState("");
  const [prevCredits, setPrevCredits] = useState("");

  const addCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast({ title: "Course name is required", variant: "destructive" });
      return;
    }
    setCourses((prev) => [
      ...prev,
      { id: nextId++, name: form.name.trim(), credits: form.credits, grade: form.grade },
    ]);
    setForm((f) => ({ ...f, name: "" }));
  };

  const removeCourse = (id: number) => setCourses((prev) => prev.filter((c) => c.id !== id));

  const reset = () => {
    setCourses([]);
    setForm({ name: "", credits: 3, grade: "A" });
    setPrevGPA("");
    setPrevCredits("");
  };

  // New courses stats
  const newPoints = courses.reduce((sum, c) => sum + GRADE_POINTS[c.grade] * c.credits, 0);
  const newCredits = courses.reduce((sum, c) => sum + c.credits, 0);
  const semesterGPA = newCredits > 0 ? newPoints / newCredits : null;

  // Previous GPA inputs
  const parsedPrevGPA = parseFloat(prevGPA);
  const parsedPrevCredits = parseInt(prevCredits, 10);
  const hasPrev =
    prevGPA !== "" &&
    prevCredits !== "" &&
    !isNaN(parsedPrevGPA) &&
    !isNaN(parsedPrevCredits) &&
    parsedPrevGPA >= 0 &&
    parsedPrevGPA <= 5 &&
    parsedPrevCredits > 0;

  // Cumulative calculation
  const prevPoints = hasPrev ? parsedPrevGPA * parsedPrevCredits : 0;
  const totalPoints = hasPrev ? prevPoints + newPoints : newPoints;
  const totalCredits = hasPrev ? parsedPrevCredits + newCredits : newCredits;
  const updatedGPA = hasPrev && totalCredits > 0 ? totalPoints / totalCredits : null;

  const displayGPA = updatedGPA ?? semesterGPA;
  const gpaClass = displayGPA !== null ? getGPAClass(displayGPA) : null;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Calculator className="h-7 w-7 text-primary" />
          GPA Calculator
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Calculate your semester GPA, or enter your current GPA to get your updated cumulative GPA.
        </p>
      </div>

      {/* Previous GPA Section */}
      <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
        <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-2">
          <History className="h-4 w-4" />
          Current GPA (Optional)
        </h2>
        <p className="text-xs text-muted-foreground mb-4">
          Fill in if you want to calculate your <strong>updated cumulative GPA</strong> after adding new courses.
          Leave blank to calculate this semester's GPA only.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm font-medium">Current GPA</label>
            <input
              type="number"
              min="0"
              max="5"
              step="0.01"
              value={prevGPA}
              onChange={(e) => setPrevGPA(e.target.value)}
              placeholder="e.g. 3.85"
              className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">Completed Credit Hours</label>
            <input
              type="number"
              min="1"
              step="1"
              value={prevCredits}
              onChange={(e) => setPrevCredits(e.target.value)}
              placeholder="e.g. 111"
              className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
        {hasPrev && (
          <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-primary" />
            Previous points: <strong className="text-foreground">{parsedPrevGPA} × {parsedPrevCredits} = {prevPoints.toFixed(2)}</strong>
          </p>
        )}
      </div>

      {/* Add Course Form */}
      <form onSubmit={addCourse} className="bg-card border border-border rounded-xl p-5 shadow-sm">
        <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-4">
          {hasPrev ? "Add New Courses (This Semester)" : "Add Courses"}
        </h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Course name (e.g. Mathematics 101)"
            className="flex-1 border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <select
            value={form.credits}
            onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })}
            className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-36"
          >
            {CREDIT_OPTIONS.map((c) => (
              <option key={c} value={c}>{c} Credit Hours</option>
            ))}
          </select>
          <select
            value={form.grade}
            onChange={(e) => setForm({ ...form, grade: e.target.value })}
            className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary w-full sm:w-32"
          >
            {GRADES.map((g) => (
              <option key={g} value={g}>{g} ({GRADE_POINTS[g].toFixed(2)})</option>
            ))}
          </select>
          <button
            type="submit"
            className="flex items-center justify-center gap-1.5 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>
      </form>

      {courses.length === 0 ? (
        <div className="text-center py-14 bg-card border border-dashed border-border rounded-xl">
          <BookOpen className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="font-medium text-muted-foreground">No courses added yet</p>
          <p className="text-sm text-muted-foreground/60 mt-1">Add your courses above to calculate your GPA.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Course list */}
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-border bg-muted/40 flex items-center justify-between">
              <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                {hasPrev ? "New Courses" : "Courses"} ({courses.length})
              </span>
              <button
                onClick={reset}
                className="text-xs text-muted-foreground hover:text-red-600 transition-colors font-medium"
              >
                Clear all
              </button>
            </div>
            <div className="divide-y divide-border">
              {courses.map((course, i) => {
                const pts = GRADE_POINTS[course.grade] * course.credits;
                return (
                  <div key={course.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/30 transition-colors">
                    <span className="text-xs text-muted-foreground w-5 text-center">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{course.name}</p>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground flex-shrink-0">
                      <span className="w-16 text-center text-xs bg-muted px-2 py-0.5 rounded-full">
                        {course.credits} hrs
                      </span>
                      <span className="w-12 text-center font-semibold text-foreground">{course.grade}</span>
                      <span className="text-xs text-muted-foreground hidden sm:inline">
                        {GRADE_POINTS[course.grade].toFixed(2)} × {course.credits} ={" "}
                        <span className="font-medium text-foreground">{pts.toFixed(2)}</span>
                      </span>
                    </div>
                    <button
                      onClick={() => removeCourse(course.id)}
                      className="text-muted-foreground hover:text-red-600 transition-colors p-1 rounded ml-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* GPA Result Cards */}
          {hasPrev ? (
            <div className="space-y-3">
              {/* Updated cumulative GPA — main result */}
              <div className={`rounded-xl p-5 border shadow-sm ${gpaClass?.bg}`}>
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <p className={`text-xs font-semibold uppercase tracking-wider mb-1 ${gpaClass?.color}`}>
                      Updated Cumulative GPA
                    </p>
                    <p className={`text-4xl font-bold ${gpaClass?.color}`}>{updatedGPA!.toFixed(2)}</p>
                    <p className={`text-sm font-medium mt-1 ${gpaClass?.color}`}>{gpaClass?.label} • out of 5.0</p>
                  </div>
                  <div className="text-right">
                    <div className={`flex items-center gap-2 justify-end text-sm font-medium ${gpaClass?.color}`}>
                      <span>{parsedPrevGPA.toFixed(2)}</span>
                      <ArrowRight className="h-4 w-4" />
                      <span className="text-lg font-bold">{updatedGPA!.toFixed(2)}</span>
                    </div>
                    <p className={`text-xs mt-1 ${gpaClass?.color}`}>
                      {updatedGPA! > parsedPrevGPA ? "▲ Improved" : updatedGPA! < parsedPrevGPA ? "▼ Decreased" : "— No change"}
                      {" "}({Math.abs(updatedGPA! - parsedPrevGPA).toFixed(2)})
                    </p>
                  </div>
                </div>
                {/* GPA bar */}
                <div className="mt-4">
                  <div className="w-full bg-white/50 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${gpaClass?.bar}`}
                      style={{ width: `${(updatedGPA! / 5) * 100}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs mt-1 opacity-60">
                    <span>0.0</span><span>5.0</span>
                  </div>
                </div>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-card border border-border rounded-xl p-3 text-center shadow-sm">
                  <p className="text-xs text-muted-foreground mb-1">Previous GPA</p>
                  <p className="text-xl font-bold">{parsedPrevGPA.toFixed(2)}</p>
                </div>
                <div className="bg-card border border-border rounded-xl p-3 text-center shadow-sm">
                  <p className="text-xs text-muted-foreground mb-1">Semester GPA</p>
                  <p className="text-xl font-bold">{semesterGPA!.toFixed(2)}</p>
                </div>
                <div className="bg-card border border-border rounded-xl p-3 text-center shadow-sm">
                  <p className="text-xs text-muted-foreground mb-1">Previous Hours</p>
                  <p className="text-xl font-bold">{parsedPrevCredits}</p>
                </div>
                <div className="bg-card border border-border rounded-xl p-3 text-center shadow-sm">
                  <p className="text-xs text-muted-foreground mb-1">Total Hours</p>
                  <p className="text-xl font-bold">{totalCredits}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-card border border-border rounded-xl p-4 text-center shadow-sm">
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total Credit Hours</p>
                <p className="text-2xl font-bold">{newCredits}</p>
              </div>
              <div className="bg-card border border-border rounded-xl p-4 text-center shadow-sm">
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Total Grade Points</p>
                <p className="text-2xl font-bold">{newPoints.toFixed(2)}</p>
              </div>
              <div className={`rounded-xl p-4 text-center shadow-sm border ${gpaClass?.bg}`}>
                <p className={`text-xs uppercase tracking-wider mb-1 font-medium ${gpaClass?.color}`}>Your GPA</p>
                <p className={`text-3xl font-bold ${gpaClass?.color}`}>{semesterGPA!.toFixed(2)}</p>
                <p className={`text-xs font-semibold mt-1 ${gpaClass?.color}`}>{gpaClass?.label} • out of 5.0</p>
              </div>
            </div>
          )}

          {/* Calculation breakdown */}
          <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Calculation Breakdown
            </h3>
            <div className="text-sm text-muted-foreground space-y-1.5 font-mono">
              {hasPrev && (
                <>
                  <div className="flex justify-between text-xs pb-2 border-b border-border mb-2">
                    <span className="font-semibold text-foreground">Previous GPA × Previous Hours</span>
                    <span>
                      {parsedPrevGPA.toFixed(2)} × {parsedPrevCredits} ={" "}
                      <span className="text-foreground font-semibold">{prevPoints.toFixed(2)}</span>
                    </span>
                  </div>
                </>
              )}
              {courses.map((c) => (
                <div key={c.id} className="flex justify-between text-xs">
                  <span className="truncate mr-4 max-w-xs">{c.name}</span>
                  <span className="flex-shrink-0">
                    {GRADE_POINTS[c.grade].toFixed(2)} × {c.credits} ={" "}
                    <span className="text-foreground font-semibold">{(GRADE_POINTS[c.grade] * c.credits).toFixed(2)}</span>
                  </span>
                </div>
              ))}
              <div className="border-t border-border pt-2 mt-2 space-y-1">
                {hasPrev && (
                  <>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Total Points = {prevPoints.toFixed(2)} + {newPoints.toFixed(2)}</span>
                      <span className="text-foreground font-semibold">{totalPoints.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Total Hours = {parsedPrevCredits} + {newCredits}</span>
                      <span className="text-foreground font-semibold">{totalCredits}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between font-semibold text-foreground text-xs pt-1">
                  <span>GPA = {totalPoints.toFixed(2)} ÷ {totalCredits}</span>
                  <span className={gpaClass?.color}>{displayGPA!.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Grade scale reference */}
          <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5" />
              Grade Scale Reference
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {GRADES.map((g) => (
                <div key={g} className="text-center bg-muted/50 rounded-lg py-1.5 px-2">
                  <p className="font-bold text-sm">{g}</p>
                  <p className="text-xs text-muted-foreground">{GRADE_POINTS[g].toFixed(2)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
