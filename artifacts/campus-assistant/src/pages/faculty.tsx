import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Users, Phone, Mail, MapPin, BookOpen, ChevronDown, GraduationCap } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface FacultyMember {
  id: number;
  name: string;
  nameAr?: string | null;
  title?: string | null;
  department?: string | null;
  departmentShort?: string | null;
  college?: string | null;
  collegeShort?: string | null;
  email?: string | null;
  phoneExtension?: string | null;
  office?: string | null;
  specialization?: string | null;
}

const COLLEGE_COLORS: Record<string, string> = {
  CSIT: "bg-blue-100 text-blue-800 border-blue-200",
  CPH:  "bg-teal-100 text-teal-800 border-teal-200",
};

const COLLEGE_ICONS: Record<string, string> = {
  CSIT: "💻",
  CPH:  "💊",
};

const TITLE_BADGE: Record<string, string> = {
  "Professor":           "bg-purple-100 text-purple-700",
  "Associate Professor": "bg-blue-100 text-blue-700",
  "Assistant Professor": "bg-green-100 text-green-700",
  "Lecturer":            "bg-yellow-100 text-yellow-700",
};

function getTitleBadge(title?: string | null) {
  if (!title) return "bg-gray-100 text-gray-700";
  for (const [key, cls] of Object.entries(TITLE_BADGE)) {
    if (title.includes(key)) return cls;
  }
  return "bg-gray-100 text-gray-700";
}

export default function Faculty() {
  const [search, setSearch] = useState("");
  const [selectedCollege, setSelectedCollege] = useState<string>("ALL");
  const [selectedDept, setSelectedDept] = useState<string>("ALL");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: allFaculty = [], isLoading } = useQuery<FacultyMember[]>({
    queryKey: ["faculty"],
    queryFn: () => fetch(`${BASE}/api/faculty`).then(r => r.json()),
  });

  // Derive distinct colleges and departments
  const colleges = useMemo(() => {
    const seen = new Map<string, { college: string; collegeShort: string }>();
    for (const m of allFaculty) {
      if (m.collegeShort && m.college && !seen.has(m.collegeShort)) {
        seen.set(m.collegeShort, { college: m.college, collegeShort: m.collegeShort });
      }
    }
    return Array.from(seen.values());
  }, [allFaculty]);

  const departments = useMemo(() => {
    const seen = new Map<string, { department: string; departmentShort: string }>();
    for (const m of allFaculty) {
      if (
        m.departmentShort && m.department &&
        !seen.has(m.departmentShort) &&
        (selectedCollege === "ALL" || m.collegeShort === selectedCollege)
      ) {
        seen.set(m.departmentShort, { department: m.department, departmentShort: m.departmentShort });
      }
    }
    return Array.from(seen.values());
  }, [allFaculty, selectedCollege]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return allFaculty.filter(m => {
      const matchCollege = selectedCollege === "ALL" || m.collegeShort === selectedCollege;
      const matchDept = selectedDept === "ALL" || m.departmentShort === selectedDept;
      const matchSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.nameAr ?? "").includes(q) ||
        (m.specialization ?? "").toLowerCase().includes(q) ||
        (m.title ?? "").toLowerCase().includes(q) ||
        (m.department ?? "").toLowerCase().includes(q);
      return matchCollege && matchDept && matchSearch;
    });
  }, [allFaculty, selectedCollege, selectedDept, search]);

  // Group filtered by department
  const byDept = useMemo(() => {
    const map = new Map<string, FacultyMember[]>();
    for (const m of filtered) {
      const key = m.department ?? "Other";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(m);
    }
    return map;
  }, [filtered]);

  function handleCollegeChange(c: string) {
    setSelectedCollege(c);
    setSelectedDept("ALL");
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <GraduationCap className="h-7 w-7 text-primary" />
          Faculty Directory
        </h1>
        <p className="text-muted-foreground mt-1">
          Browse faculty members by college and department, or search by name or specialization.
        </p>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, specialization, or title..."
          className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
      </div>

      {/* College tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => handleCollegeChange("ALL")}
          className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
            selectedCollege === "ALL"
              ? "bg-primary text-primary-foreground border-primary"
              : "border-border text-muted-foreground hover:bg-muted"
          }`}
        >
          All Colleges ({allFaculty.length})
        </button>
        {colleges.map(c => (
          <button
            key={c.collegeShort}
            onClick={() => handleCollegeChange(c.collegeShort)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors flex items-center gap-1.5 ${
              selectedCollege === c.collegeShort
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            <span>{COLLEGE_ICONS[c.collegeShort] ?? "🏛️"}</span>
            {c.collegeShort}
          </button>
        ))}
      </div>

      {/* Department filter (only when a college is selected) */}
      {selectedCollege !== "ALL" && departments.length > 1 && (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-sm text-muted-foreground font-medium">Department:</span>
          <button
            onClick={() => setSelectedDept("ALL")}
            className={`px-3 py-1 rounded-md text-sm border transition-colors ${
              selectedDept === "ALL"
                ? "bg-secondary text-secondary-foreground border-secondary"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            All
          </button>
          {departments.map(d => (
            <button
              key={d.departmentShort}
              onClick={() => setSelectedDept(d.departmentShort)}
              className={`px-3 py-1 rounded-md text-sm border transition-colors ${
                selectedDept === d.departmentShort
                  ? "bg-secondary text-secondary-foreground border-secondary"
                  : "border-border text-muted-foreground hover:bg-muted"
              }`}
            >
              {d.department}
            </button>
          ))}
        </div>
      )}

      {/* Results summary */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {isLoading ? "Loading..." : `${filtered.length} faculty member${filtered.length !== 1 ? "s" : ""} found`}
        </p>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="space-y-3">
          {[1,2,3,4].map(i => (
            <div key={i} className="h-20 rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && filtered.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No faculty members found</p>
          <p className="text-sm mt-1">Try a different search term or filter</p>
        </div>
      )}

      {/* Faculty grouped by department */}
      {!isLoading && Array.from(byDept.entries()).map(([dept, members]) => (
        <div key={dept} className="space-y-2">
          {/* Department header */}
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">{dept}</h2>
            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
              {members.length} member{members.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {members.map(member => {
              const isExpanded = expandedId === member.id;
              const colorCls = COLLEGE_COLORS[member.collegeShort ?? ""] ?? "bg-gray-100 text-gray-700 border-gray-200";
              const badgeCls = getTitleBadge(member.title);
              return (
                <div
                  key={member.id}
                  className="bg-card border border-border rounded-lg overflow-hidden transition-shadow hover:shadow-md"
                >
                  {/* Card header — always visible */}
                  <button
                    className="w-full text-left p-4"
                    onClick={() => setExpandedId(isExpanded ? null : member.id)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-foreground text-sm">{member.name}</p>
                          {member.nameAr && (
                            <p className="text-xs text-muted-foreground font-arabic">{member.nameAr}</p>
                          )}
                        </div>
                        <p className={`mt-1 inline-block text-xs px-2 py-0.5 rounded-full font-medium ${badgeCls}`}>
                          {member.title ?? "Faculty"}
                        </p>
                        {member.specialization && (
                          <p className="mt-1.5 text-xs text-muted-foreground line-clamp-1">
                            {member.specialization}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${colorCls}`}>
                          {member.collegeShort}
                        </span>
                        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                      </div>
                    </div>
                  </button>

                  {/* Expanded details */}
                  {isExpanded && (
                    <div className="border-t border-border px-4 pb-4 pt-3 space-y-2 bg-muted/30">
                      {member.office && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-primary" />
                          <span>{member.office}</span>
                        </div>
                      )}
                      {member.phoneExtension && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Phone className="h-3.5 w-3.5 flex-shrink-0 text-primary" />
                          <span>Ext. {member.phoneExtension}</span>
                          <span className="text-xs">· +966-13-589-<b>{member.phoneExtension}</b></span>
                        </div>
                      )}
                      {member.email && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Mail className="h-3.5 w-3.5 flex-shrink-0 text-primary" />
                          <a
                            href={`mailto:${member.email}`}
                            className="text-primary hover:underline"
                            onClick={e => e.stopPropagation()}
                          >
                            {member.email}
                          </a>
                        </div>
                      )}
                      {member.specialization && (
                        <div className="flex items-start gap-2 text-sm text-muted-foreground">
                          <BookOpen className="h-3.5 w-3.5 flex-shrink-0 text-primary mt-0.5" />
                          <span>{member.specialization}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
