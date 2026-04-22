import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import {
  Users, MapPin, Clock, Mail, ChevronLeft, Star, CheckCircle2, LogOut, Trophy, ExternalLink
} from "lucide-react";

// KFU college → official student activities page
const KFU_COLLEGE_URLS: Record<string, string> = {
  LAW:  "https://www.kfu.edu.sa/en/Colleges/law/Pages/table-34.aspx",
  BUS:  "https://www.kfu.edu.sa/en/Centers/Innovation/Pages/Student-club.aspx",
  AMS:  "https://www.kfu.edu.sa/en/Colleges/appliedmedical_sciences/Pages/stu_act.aspx",
};
const KFU_DEFAULT_CLUBS_URL = "https://www.kfu.edu.sa/en/Deans/AhsaaStudent/Pages/vdfsass.aspx";

function getKfuUrl(shortName: string | null): string {
  return KFU_COLLEGE_URLS[shortName ?? ""] ?? KFU_DEFAULT_CLUBS_URL;
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface College { id: number; name: string; shortName: string | null; icon: string | null; color: string | null; }
interface Club { id: number; collegeId: number; name: string; description: string | null; meetingSchedule: string | null; location: string | null; presidentName: string | null; contactEmail: string | null; memberCount: number | null; isActive: boolean | null; }
interface Registration { id: number; clubId: number; clubName: string; description: string | null; meetingSchedule: string | null; location: string | null; presidentName: string | null; collegeId: number; isActive: boolean | null; registeredAt: string; }

const COLOR_MAP: Record<string, { bg: string; text: string; border: string; badge: string }> = {
  blue:   { bg: "bg-blue-50",   text: "text-blue-700",   border: "border-blue-200",   badge: "bg-blue-100 text-blue-700" },
  orange: { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200", badge: "bg-orange-100 text-orange-700" },
  green:  { bg: "bg-green-50",  text: "text-green-700",  border: "border-green-200",  badge: "bg-green-100 text-green-700" },
  purple: { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200", badge: "bg-purple-100 text-purple-700" },
  red:    { bg: "bg-red-50",    text: "text-red-700",    border: "border-red-200",    badge: "bg-red-100 text-red-700" },
  cyan:   { bg: "bg-cyan-50",   text: "text-cyan-700",   border: "border-cyan-200",   badge: "bg-cyan-100 text-cyan-700" },
  teal:   { bg: "bg-teal-50",   text: "text-teal-700",   border: "border-teal-200",   badge: "bg-teal-100 text-teal-700" },
  yellow: { bg: "bg-yellow-50", text: "text-yellow-700", border: "border-yellow-200", badge: "bg-yellow-100 text-yellow-700" },
  slate:  { bg: "bg-slate-50",  text: "text-slate-700",  border: "border-slate-200",  badge: "bg-slate-100 text-slate-700" },
  rose:   { bg: "bg-rose-50",   text: "text-rose-700",   border: "border-rose-200",   badge: "bg-rose-100 text-rose-700" },
  indigo: { bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200", badge: "bg-indigo-100 text-indigo-700" },
  pink:   { bg: "bg-pink-50",   text: "text-pink-700",   border: "border-pink-200",   badge: "bg-pink-100 text-pink-700" },
  lime:   { bg: "bg-lime-50",   text: "text-lime-700",   border: "border-lime-200",   badge: "bg-lime-100 text-lime-700" },
  amber:  { bg: "bg-amber-50",  text: "text-amber-700",  border: "border-amber-200",  badge: "bg-amber-100 text-amber-700" },
};

function getColor(color: string | null) {
  return COLOR_MAP[color ?? "blue"] ?? COLOR_MAP["blue"];
}

type View = { type: "list" } | { type: "college"; college: College } | { type: "club"; club: Club; college: College };

export default function Clubs() {
  const { student } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [view, setView] = useState<View>({ type: "list" });
  const [activeTab, setActiveTab] = useState<"browse" | "mine">("browse");

  const { data: colleges = [] } = useQuery<College[]>({
    queryKey: ["colleges"],
    queryFn: async () => (await fetch(`${BASE}/api/clubs/colleges`)).json(),
  });

  const { data: clubs = [] } = useQuery<Club[]>({
    queryKey: ["clubs", view.type === "college" ? view.college.id : null],
    queryFn: async () => {
      if (view.type !== "college") return [];
      return (await fetch(`${BASE}/api/clubs?collegeId=${view.college.id}`)).json();
    },
    enabled: view.type === "college",
  });

  const { data: myRegs = [] } = useQuery<Registration[]>({
    queryKey: ["myRegs", student?.studentId],
    queryFn: async () => (await fetch(`${BASE}/api/clubs/registrations/${student!.studentId}`)).json(),
    enabled: !!student,
  });

  const registeredClubIds = new Set(myRegs.map((r) => r.clubId));

  const joinMutation = useMutation({
    mutationFn: async (clubId: number) => {
      const r = await fetch(`${BASE}/api/clubs/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: student!.studentId, clubId }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error); }
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myRegs"] });
      qc.invalidateQueries({ queryKey: ["clubs"] });
      toast({ title: "Joined successfully!", description: "You are now a member of this club." });
    },
    onError: (e: Error) => toast({ title: "Could not join", description: e.message, variant: "destructive" }),
  });

  const leaveMutation = useMutation({
    mutationFn: async (regId: number) => {
      const r = await fetch(`${BASE}/api/clubs/register/${regId}`, { method: "DELETE" });
      if (!r.ok) throw new Error("Failed to leave club");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myRegs"] });
      qc.invalidateQueries({ queryKey: ["clubs"] });
      toast({ title: "Left club", description: "You have been removed from this club." });
    },
    onError: () => toast({ title: "Error", description: "Could not leave club.", variant: "destructive" }),
  });

  // ── breadcrumb / back nav ──────────────────────────────────────────────────
  const goHome = () => { setView({ type: "list" }); setActiveTab("browse"); };
  const goCollege = (college: College) => setView({ type: "college", college });
  const goClub = (club: Club) => {
    if (view.type === "college") setView({ type: "club", club, college: view.college });
  };
  const backToCollege = () => {
    if (view.type === "club") setView({ type: "college", college: view.college });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Trophy className="h-7 w-7 text-primary" />
            KFU Clubs
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Explore clubs by college, join activities, and manage your memberships.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { goHome(); setActiveTab("browse"); }} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === "browse" ? "bg-primary text-primary-foreground" : "border border-border hover:bg-muted"}`}>
            Browse Colleges
          </button>
          <button onClick={() => { goHome(); setActiveTab("mine"); }} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${activeTab === "mine" ? "bg-primary text-primary-foreground" : "border border-border hover:bg-muted"}`}>
            <Star className="h-3.5 w-3.5" />
            My Clubs {myRegs.length > 0 && <span className="bg-white/20 rounded-full px-1.5 text-xs">{myRegs.length}</span>}
          </button>
        </div>
      </div>

      {/* MY CLUBS TAB */}
      {activeTab === "mine" && (
        <div className="space-y-4">
          {myRegs.length === 0 ? (
            <div className="text-center py-16 bg-card border border-dashed border-border rounded-xl">
              <Star className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="font-medium text-muted-foreground">You haven't joined any clubs yet</p>
              <p className="text-sm text-muted-foreground/60 mt-1">Browse colleges and join a club that interests you.</p>
              <button onClick={() => setActiveTab("browse")} className="mt-4 bg-primary text-primary-foreground px-5 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">
                Browse Clubs
              </button>
            </div>
          ) : (
            myRegs.map((reg) => {
              const college = colleges.find((c) => c.id === reg.collegeId);
              const c = getColor(college?.color ?? null);
              return (
                <div key={reg.id} className={`bg-card border rounded-xl p-5 shadow-sm border-l-4 ${c.border}`}>
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-base">{reg.clubName}</h3>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${c.badge}`}>
                          {college?.shortName ?? college?.name}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Member
                        </span>
                      </div>
                      {reg.description && <p className="text-sm text-muted-foreground line-clamp-2">{reg.description}</p>}
                      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground mt-2">
                        {reg.meetingSchedule && <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{reg.meetingSchedule}</span>}
                        {reg.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{reg.location}</span>}
                      </div>
                    </div>
                    <button
                      onClick={() => leaveMutation.mutate(reg.id)}
                      disabled={leaveMutation.isPending}
                      className="flex items-center gap-1.5 text-sm text-muted-foreground border border-border px-3 py-1.5 rounded-lg hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors flex-shrink-0"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Leave
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* BROWSE TAB */}
      {activeTab === "browse" && (
        <>
          {/* Breadcrumb */}
          {view.type !== "list" && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <button onClick={goHome} className="hover:text-foreground transition-colors">Colleges</button>
              {view.type !== "list" && (
                <>
                  <span>/</span>
                  {view.type === "club" ? (
                    <>
                      <button onClick={backToCollege} className="hover:text-foreground transition-colors">{view.college.name}</button>
                      <span>/</span>
                      <span className="text-foreground font-medium">{view.club.name}</span>
                    </>
                  ) : (
                    <span className="text-foreground font-medium">{view.college.name}</span>
                  )}
                </>
              )}
            </div>
          )}

          {/* COLLEGE LIST */}
          {view.type === "list" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {colleges.map((college) => {
                const c = getColor(college.color);
                const clubCount = 0;
                return (
                  <button
                    key={college.id}
                    onClick={() => goCollege(college)}
                    className={`text-left rounded-xl border p-5 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 ${c.bg} ${c.border}`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-3xl">{college.icon}</span>
                      <div className="min-w-0">
                        <p className={`font-semibold text-sm leading-snug ${c.text}`}>{college.name}</p>
                        <p className={`text-xs mt-1 opacity-70 ${c.text}`}>{college.shortName}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* CLUB LIST */}
          {view.type === "college" && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <button onClick={goHome} className="text-muted-foreground hover:text-foreground transition-colors">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{view.college.icon}</span>
                  <div>
                    <h2 className="font-bold text-lg">{view.college.name}</h2>
                    <p className="text-xs text-muted-foreground">{clubs.length} club{clubs.length !== 1 ? "s" : ""} available</p>
                  </div>
                </div>
              </div>
              {clubs.length === 0 ? (
                <div className="text-center py-12 bg-card border border-dashed border-border rounded-xl">
                  <p className="text-muted-foreground">No clubs found for this college.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {clubs.map((club) => {
                    const isJoined = registeredClubIds.has(club.id);
                    const c = getColor(view.college.color);
                    return (
                      <div key={club.id} className="bg-card border border-border rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                        <div className={`px-4 py-3 ${c.bg} border-b ${c.border}`}>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className={`font-semibold text-sm ${c.text}`}>{club.name}</h3>
                            {isJoined && (
                              <span className="flex items-center gap-1 text-xs text-green-600 font-medium bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
                                <CheckCircle2 className="h-3 w-3" /> Joined
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                            <Users className="h-3 w-3" />
                            <span>{club.memberCount ?? 0} members</span>
                          </div>
                        </div>
                        <div className="p-4 space-y-3">
                          <p className="text-sm text-muted-foreground line-clamp-2">{club.description}</p>
                          <div className="space-y-1.5 text-xs text-muted-foreground">
                            {club.meetingSchedule && <div className="flex items-start gap-1.5"><Clock className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" /><span>{club.meetingSchedule}</span></div>}
                            {club.location && <div className="flex items-start gap-1.5"><MapPin className="h-3.5 w-3.5 flex-shrink-0 mt-0.5" /><span>{club.location}</span></div>}
                          </div>
                          <div className="flex gap-2 pt-1">
                            <button
                              onClick={() => goClub(club)}
                              className="flex-1 border border-border px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-muted transition-colors"
                            >
                              View Details
                            </button>
                            {isJoined ? (
                              <button
                                onClick={() => { const reg = myRegs.find((r) => r.clubId === club.id); if (reg) leaveMutation.mutate(reg.id); }}
                                disabled={leaveMutation.isPending}
                                className="flex-1 border border-red-200 text-red-600 bg-red-50 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors"
                              >
                                Leave
                              </button>
                            ) : (
                              <button
                                onClick={() => { if (club.isActive) { window.open(getKfuUrl(view.college.shortName), "_blank"); joinMutation.mutate(club.id); } }}
                                disabled={!club.isActive}
                                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${club.isActive ? `${c.bg} ${c.text} border ${c.border} hover:opacity-80` : "bg-muted text-muted-foreground cursor-not-allowed"}`}
                              >
                                {club.isActive ? <><ExternalLink className="h-3 w-3" /> Join on KFU</> : "Closed"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* CLUB DETAIL */}
          {view.type === "club" && (
            <div className="space-y-4 max-w-2xl">
              <button onClick={backToCollege} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
                <ChevronLeft className="h-4 w-4" /> Back to {view.college.name}
              </button>

              {(() => {
                const club = view.club;
                const college = view.college;
                const c = getColor(college.color);
                const isJoined = registeredClubIds.has(club.id);
                const reg = myRegs.find((r) => r.clubId === club.id);

                return (
                  <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
                    <div className={`px-6 py-5 ${c.bg} border-b ${c.border}`}>
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xl">{college.icon}</span>
                            <span className={`text-xs font-medium ${c.text}`}>{college.name}</span>
                          </div>
                          <h2 className={`text-xl font-bold ${c.text}`}>{club.name}</h2>
                          <div className="flex items-center gap-1 mt-2 text-sm text-muted-foreground">
                            <Users className="h-4 w-4" />
                            <span>{club.memberCount ?? 0} members</span>
                            {club.isActive ? (
                              <span className="ml-2 text-xs text-green-600 font-medium bg-green-50 px-2 py-0.5 rounded-full border border-green-200">Open for registration</span>
                            ) : (
                              <span className="ml-2 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full border">Closed</span>
                            )}
                          </div>
                        </div>
                        {isJoined ? (
                          <button
                            onClick={() => { if (reg) leaveMutation.mutate(reg.id); }}
                            disabled={leaveMutation.isPending}
                            className="flex items-center gap-2 border border-red-200 text-red-600 bg-red-50 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors"
                          >
                            <LogOut className="h-4 w-4" /> Leave Club
                          </button>
                        ) : (
                          <button
                            onClick={() => { if (club.isActive) { window.open(getKfuUrl(college.shortName), "_blank"); joinMutation.mutate(club.id); } }}
                            disabled={!club.isActive}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${club.isActive ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-muted text-muted-foreground cursor-not-allowed"}`}
                          >
                            <ExternalLink className="h-4 w-4" />
                            Join on KFU
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="p-6 space-y-5">
                      {club.description && (
                        <div>
                          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">About</h3>
                          <p className="text-sm text-foreground leading-relaxed">{club.description}</p>
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {club.meetingSchedule && (
                          <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                            <Clock className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Meeting Schedule</p>
                              <p className="text-sm">{club.meetingSchedule}</p>
                            </div>
                          </div>
                        )}
                        {club.location && (
                          <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                            <MapPin className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Location</p>
                              <p className="text-sm">{club.location}</p>
                            </div>
                          </div>
                        )}
                        {club.presidentName && (
                          <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                            <Star className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Club President</p>
                              <p className="text-sm">{club.presidentName}</p>
                            </div>
                          </div>
                        )}
                        {club.contactEmail && (
                          <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                            <Mail className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Contact</p>
                              <a href={`mailto:${club.contactEmail}`} className="text-sm text-primary hover:underline">{club.contactEmail}</a>
                            </div>
                          </div>
                        )}
                      </div>
                      {isJoined && (
                        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700 font-medium">
                          <CheckCircle2 className="h-4 w-4" />
                          You are a member of this club. See you at the next meeting!
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </>
      )}
    </div>
  );
}
