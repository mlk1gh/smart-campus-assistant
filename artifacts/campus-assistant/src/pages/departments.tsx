import { useState } from "react";
import { useListDepartments } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Building2, Mail, Phone, Clock, Globe, Search,
  Code2, Cpu, Stethoscope, Briefcase, Leaf, Heart,
  BookOpen, FlaskConical, Pill, Activity, Palette,
  Scale, Smile, ClipboardList, Users, Microscope,
  Monitor, Library, Server,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const DEPT_ICONS: Record<string, React.ReactNode> = {
  "college of computer science & information technology": <Code2 className="h-5 w-5" />,
  "college of engineering": <Cpu className="h-5 w-5" />,
  "college of medicine": <Stethoscope className="h-5 w-5" />,
  "college of business administration": <Briefcase className="h-5 w-5" />,
  "college of agricultural & food sciences": <Leaf className="h-5 w-5" />,
  "college of veterinary medicine": <Heart className="h-5 w-5" />,
  "college of education": <BookOpen className="h-5 w-5" />,
  "college of science": <FlaskConical className="h-5 w-5" />,
  "college of clinical pharmacy": <Pill className="h-5 w-5" />,
  "college of applied medical sciences": <Activity className="h-5 w-5" />,
  "college of arts": <Palette className="h-5 w-5" />,
  "college of law": <Scale className="h-5 w-5" />,
  "college of dentistry": <Smile className="h-5 w-5" />,
  "deanship of admissions & registration": <ClipboardList className="h-5 w-5" />,
  "deanship of student affairs": <Users className="h-5 w-5" />,
  "deanship of scientific research": <Microscope className="h-5 w-5" />,
  "deanship of e-learning & distance learning": <Monitor className="h-5 w-5" />,
  "university library": <Library className="h-5 w-5" />,
  "it & technical support center": <Server className="h-5 w-5" />,
};

const CATEGORY_STYLE: Record<string, { label: string; color: string }> = {
  college: { label: "College", color: "bg-blue-50 text-blue-700 border-blue-200" },
  administration: { label: "Administration", color: "bg-amber-50 text-amber-700 border-amber-200" },
  service: { label: "Service", color: "bg-green-50 text-green-700 border-green-200" },
};

const FILTERS = ["All", "College", "Administration", "Service"];

export default function Departments() {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const { data: departments = [], isLoading } = useListDepartments() as { data: any[]; isLoading: boolean };

  const filtered = departments.filter((d) => {
    const matchesSearch =
      !search ||
      d.name?.toLowerCase().includes(search.toLowerCase()) ||
      d.description?.toLowerCase().includes(search.toLowerCase());
    const matchesFilter =
      activeFilter === "All" ||
      (d.category ?? "").toLowerCase() === activeFilter.toLowerCase();
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Departments & Offices</h1>
        <p className="text-muted-foreground mt-1">
          Official colleges, deanships, and support services at King Faisal University — Al-Ahsa.
        </p>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search departments..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {FILTERS.map((f) => (
            <Badge
              key={f}
              variant={activeFilter === f ? "default" : "outline"}
              className="cursor-pointer px-3 py-1"
              onClick={() => setActiveFilter(f)}
            >
              {f}
            </Badge>
          ))}
        </div>
      </div>

      {!isLoading && (
        <p className="text-sm text-muted-foreground">
          Showing <span className="font-medium text-foreground">{filtered.length}</span> of {departments.length} departments
        </p>
      )}

      {/* Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {isLoading ? (
          Array(6).fill(0).map((_, i) => (
            <Card key={i} className="p-5">
              <Skeleton className="h-6 w-2/3 mb-3" />
              <Skeleton className="h-4 w-full mb-1" />
              <Skeleton className="h-4 w-5/6 mb-4" />
              <Skeleton className="h-4 w-1/2 mb-1" />
              <Skeleton className="h-4 w-2/5" />
            </Card>
          ))
        ) : filtered.length === 0 ? (
          <div className="col-span-2 text-center py-20 bg-card rounded-lg border border-dashed">
            <Building2 className="mx-auto h-10 w-10 text-muted-foreground mb-4 opacity-50" />
            <h3 className="text-lg font-medium text-foreground">No departments found</h3>
            <p className="text-sm text-muted-foreground mt-1">Try a different search or filter.</p>
          </div>
        ) : (
          filtered.map((dept) => {
            const cat = CATEGORY_STYLE[dept.category ?? ""] ?? { label: dept.category ?? "", color: "bg-gray-50 text-gray-700 border-gray-200" };
            const icon = DEPT_ICONS[dept.name?.toLowerCase()] ?? <Building2 className="h-5 w-5" />;
            return (
              <Card key={dept.id} className="overflow-hidden hover:shadow-md transition-shadow">
                <CardContent className="p-0">
                  {/* Header */}
                  <div className="p-5 border-b border-border bg-gradient-to-br from-background to-muted/30">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className={`p-2.5 rounded-lg border ${cat.color} shrink-0`}>
                        {icon}
                      </div>
                      <Badge variant="outline" className={`text-xs ${cat.color} shrink-0`}>
                        {cat.label}
                      </Badge>
                    </div>
                    <h3 className="text-base font-semibold text-foreground leading-tight">{dept.name}</h3>
                    {dept.description && (
                      <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed line-clamp-2">
                        {dept.description}
                      </p>
                    )}
                  </div>

                  {/* Contact info — no location (see Campus Locations page) */}
                  <div className="p-5 space-y-2.5">
                    {dept.contactEmail && (
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                        <a href={`mailto:${dept.contactEmail}`} className="text-primary hover:underline truncate">
                          {dept.contactEmail}
                        </a>
                      </div>
                    )}
                    {dept.contactPhone && (
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                        <a href={`tel:${dept.contactPhone}`} className="text-primary hover:underline">
                          {dept.contactPhone}
                        </a>
                      </div>
                    )}
                    {dept.officeHours && (
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="text-foreground/80">{dept.officeHours}</span>
                      </div>
                    )}
                    {dept.website && (
                      <div className="pt-1">
                        <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5 w-full" asChild>
                          <a href={dept.website} target="_blank" rel="noopener noreferrer">
                            <Globe className="h-3.5 w-3.5" />
                            Visit Official Page on kfu.edu.sa
                          </a>
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
