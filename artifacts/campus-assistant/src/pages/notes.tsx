import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import {
  LayoutDashboard, FileText, Zap, PenTool, BookOpen, Folder,
  Star, Search, Upload, Plus, Trash2, Edit3, Heart, ChevronLeft,
  Save, X, Bold, List, RotateCcw, Eraser, Circle, Pencil,
  ArrowLeft, FolderOpen, Clock, FilePlus, Palette
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

// ── Types ─────────────────────────────────────────────────────────────────────
interface Note {
  id: number;
  studentId: string;
  subjectId: number | null;
  title: string;
  noteType: string;
  content: string | null;
  mainPoints: string | null;
  definitions: string | null;
  examples: string | null;
  summary: string | null;
  fileName: string | null;
  fileType: string | null;
  isFavorite: boolean | null;
  hasCanvas: boolean;
  hasFile: boolean;
  createdAt: string;
  updatedAt: string;
}

interface NoteDetail extends Note {
  canvasData: string | null;
  fileData: string | null;
}

interface Subject {
  id: number;
  studentId: string;
  name: string;
  color: string;
  icon: string;
  createdAt: string;
}

interface Stroke {
  color: string;
  size: number;
  tool: "pen" | "eraser";
  points: { x: number; y: number; p: number }[];
}

type View = "dashboard" | "all" | "quick" | "handwriting" | "lecture" | "subjects" | "favorites" | "search" | "files" | "editor" | "canvas-editor" | "lecture-editor" | "file-editor" | "subject-detail";

const SUBJECT_COLORS: Record<string, string> = {
  blue: "bg-blue-100 text-blue-800 border-blue-300",
  green: "bg-green-100 text-green-800 border-green-300",
  purple: "bg-purple-100 text-purple-800 border-purple-300",
  red: "bg-red-100 text-red-800 border-red-300",
  orange: "bg-orange-100 text-orange-800 border-orange-300",
  teal: "bg-teal-100 text-teal-800 border-teal-300",
  pink: "bg-pink-100 text-pink-800 border-pink-300",
  yellow: "bg-yellow-100 text-yellow-800 border-yellow-300",
};

const SUBJECT_DOT: Record<string, string> = {
  blue: "bg-blue-500",
  green: "bg-green-500",
  purple: "bg-purple-500",
  red: "bg-red-500",
  orange: "bg-orange-500",
  teal: "bg-teal-500",
  pink: "bg-pink-500",
  yellow: "bg-yellow-500",
};

const PEN_COLORS = ["#1e293b", "#2563eb", "#16a34a", "#dc2626", "#9333ea", "#ea580c", "#0891b2", "#db2777"];
const PEN_SIZES = [2, 4, 8];
const NOTE_TYPE_ICONS: Record<string, string> = { text: "📝", handwritten: "✏️", lecture: "🎓", quick: "⚡", file: "📄" };

// ── Helpers ───────────────────────────────────────────────────────────────────
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function fmtTime(d: string) {
  return new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

// ── Canvas drawing helper ─────────────────────────────────────────────────────
function redraw(ctx: CanvasRenderingContext2D, strokes: Stroke[], w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  for (const s of strokes) {
    if (s.points.length < 1) continue;
    ctx.beginPath();
    ctx.strokeStyle = s.tool === "eraser" ? "#ffffff" : s.color;
    ctx.lineWidth = s.tool === "eraser" ? s.size * 5 : s.size * (s.points[0]?.p || 0.5) * 1.5 + s.size * 0.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (s.points.length === 1) {
      ctx.arc(s.points[0].x, s.points[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fillStyle = s.tool === "eraser" ? "#ffffff" : s.color;
      ctx.fill();
      continue;
    }
    ctx.moveTo(s.points[0].x, s.points[0].y);
    for (let i = 1; i < s.points.length - 1; i++) {
      const mx = (s.points[i].x + s.points[i + 1].x) / 2;
      const my = (s.points[i].y + s.points[i + 1].y) / 2;
      ctx.quadraticCurveTo(s.points[i].x, s.points[i].y, mx, my);
    }
    ctx.lineTo(s.points[s.points.length - 1].x, s.points[s.points.length - 1].y);
    ctx.stroke();
  }
}

// ── Handwriting Canvas Component ──────────────────────────────────────────────
function HandwritingCanvas({
  initialData,
  onSave,
  onBack,
  noteTitle,
}: {
  initialData?: string | null;
  onSave: (canvasData: string, title: string) => void;
  onBack: () => void;
  noteTitle?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [strokes, setStrokes] = useState<Stroke[]>(() => {
    if (initialData) { try { return JSON.parse(initialData); } catch { return []; } }
    return [];
  });
  const [currentStroke, setCurrentStroke] = useState<Stroke | null>(null);
  const [penColor, setPenColor] = useState(PEN_COLORS[0]);
  const [penSize, setPenSize] = useState(PEN_SIZES[1]);
  const [tool, setTool] = useState<"pen" | "eraser">("pen");
  const [title, setTitle] = useState(noteTitle ?? "Handwritten Note");
  const isDrawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    redraw(ctx, strokes, canvas.width, canvas.height);
    if (currentStroke) {
      ctx.beginPath();
      ctx.strokeStyle = currentStroke.tool === "eraser" ? "#ffffff" : currentStroke.color;
      ctx.lineWidth = currentStroke.tool === "eraser" ? currentStroke.size * 5 : currentStroke.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (currentStroke.points.length > 0) {
        ctx.moveTo(currentStroke.points[0].x, currentStroke.points[0].y);
        for (const p of currentStroke.points) ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
    }
  }, [strokes, currentStroke]);

  function getPos(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = canvasRef.current!.getBoundingClientRect();
    const scaleX = canvasRef.current!.width / rect.width;
    const scaleY = canvasRef.current!.height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY, p: e.pressure || 0.5 };
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.preventDefault();
    canvasRef.current?.setPointerCapture(e.pointerId);
    isDrawing.current = true;
    const pos = getPos(e);
    setCurrentStroke({ color: penColor, size: penSize, tool, points: [pos] });
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawing.current || !currentStroke) return;
    e.preventDefault();
    const pos = getPos(e);
    setCurrentStroke(s => s ? { ...s, points: [...s.points, pos] } : s);
  }

  function onPointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    e.preventDefault();
    if (!currentStroke) return;
    isDrawing.current = false;
    setStrokes(prev => [...prev, currentStroke]);
    setCurrentStroke(null);
  }

  function undo() {
    setStrokes(prev => prev.slice(0, -1));
  }

  function clearAll() {
    if (confirm("Clear entire canvas?")) setStrokes([]);
  }

  function handleSave() {
    onSave(JSON.stringify(strokes), title);
  }

  return (
    <div className="flex flex-col h-full gap-3">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><ArrowLeft className="h-5 w-5" /></button>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="flex-1 text-lg font-semibold bg-transparent border-b border-border focus:outline-none focus:border-primary py-0.5"
          placeholder="Note title..."
        />
        <button onClick={handleSave} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90">
          <Save className="h-4 w-4" /> Save
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 p-2 bg-card border border-border rounded-lg">
        {/* Tool */}
        <div className="flex gap-1">
          <button onClick={() => setTool("pen")} className={`p-1.5 rounded-md transition-colors ${tool === "pen" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`} title="Pen"><Pencil className="h-4 w-4" /></button>
          <button onClick={() => setTool("eraser")} className={`p-1.5 rounded-md transition-colors ${tool === "eraser" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`} title="Eraser"><Eraser className="h-4 w-4" /></button>
        </div>
        <div className="w-px h-6 bg-border" />
        {/* Colors */}
        <div className="flex gap-1.5 flex-wrap">
          {PEN_COLORS.map(c => (
            <button key={c} onClick={() => { setPenColor(c); setTool("pen"); }} className={`w-5 h-5 rounded-full border-2 transition-transform ${penColor === c && tool === "pen" ? "border-foreground scale-125" : "border-transparent"}`} style={{ backgroundColor: c }} />
          ))}
        </div>
        <div className="w-px h-6 bg-border" />
        {/* Sizes */}
        <div className="flex items-center gap-2">
          {PEN_SIZES.map(s => (
            <button key={s} onClick={() => setPenSize(s)} className={`flex items-center justify-center rounded-full transition-all ${penSize === s ? "ring-2 ring-primary" : ""}`} style={{ width: s * 4 + 12, height: s * 4 + 12, backgroundColor: penColor }}>
              <span className="sr-only">{s}px</span>
            </button>
          ))}
        </div>
        <div className="w-px h-6 bg-border" />
        {/* Actions */}
        <button onClick={undo} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground" title="Undo"><RotateCcw className="h-4 w-4" /></button>
        <button onClick={clearAll} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground" title="Clear all"><X className="h-4 w-4" /></button>
      </div>

      {/* Canvas */}
      <div className="flex-1 rounded-lg border border-border overflow-hidden bg-white shadow-inner" style={{ cursor: tool === "eraser" ? "cell" : "crosshair", touchAction: "none" }}>
        <canvas
          ref={canvasRef}
          width={1200}
          height={800}
          className="w-full h-full"
          style={{ touchAction: "none" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
        />
      </div>
      <p className="text-xs text-muted-foreground text-center">Use stylus, touch, or mouse to write · Tip: Use pressure-sensitive stylus for best results</p>
    </div>
  );
}

// ── Text Note Editor ──────────────────────────────────────────────────────────
function TextEditor({
  note,
  subjects,
  onSave,
  onBack,
}: {
  note?: Partial<Note>;
  subjects: Subject[];
  onSave: (data: Partial<Note>) => void;
  onBack: () => void;
}) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [subjectId, setSubjectId] = useState<number | null>(note?.subjectId ?? null);
  const contentRef = useRef<HTMLTextAreaElement>(null);

  function insertBold() {
    const ta = contentRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const sel = content.slice(start, end);
    const newContent = content.slice(0, start) + `**${sel || "bold text"}**` + content.slice(end);
    setContent(newContent);
  }

  function insertBullet() {
    const ta = contentRef.current;
    if (!ta) return;
    const lineStart = content.lastIndexOf("\n", ta.selectionStart - 1) + 1;
    const newContent = content.slice(0, lineStart) + "• " + content.slice(lineStart);
    setContent(newContent);
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><ArrowLeft className="h-5 w-5" /></button>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="flex-1 text-lg font-semibold bg-transparent border-b border-border focus:outline-none focus:border-primary py-0.5"
          placeholder="Note title..."
        />
        <button
          onClick={() => onSave({ title, content, subjectId })}
          disabled={!title.trim()}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
        >
          <Save className="h-4 w-4" /> Save
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        <button onClick={insertBold} className="flex items-center gap-1 px-2 py-1 rounded border border-border text-xs hover:bg-muted font-bold">B Bold</button>
        <button onClick={insertBullet} className="flex items-center gap-1 px-2 py-1 rounded border border-border text-xs hover:bg-muted">• Bullet</button>
        <div className="flex-1" />
        <select
          value={subjectId ?? ""}
          onChange={e => setSubjectId(e.target.value ? parseInt(e.target.value) : null)}
          className="text-xs border border-border rounded px-2 py-1 bg-background"
        >
          <option value="">No subject</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
        </select>
      </div>

      <textarea
        ref={contentRef}
        value={content}
        onChange={e => setContent(e.target.value)}
        className="flex-1 w-full p-4 border border-border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/40 text-sm font-mono leading-relaxed bg-card"
        placeholder="Start writing your note here...&#10;&#10;**bold text** for bold&#10;• Bullet points"
        rows={16}
      />
    </div>
  );
}

// ── Lecture Note Editor ───────────────────────────────────────────────────────
function LectureEditor({
  note,
  subjects,
  onSave,
  onBack,
}: {
  note?: Partial<Note>;
  subjects: Subject[];
  onSave: (data: Partial<Note>) => void;
  onBack: () => void;
}) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [mainPoints, setMainPoints] = useState(note?.mainPoints ?? "");
  const [definitions, setDefinitions] = useState(note?.definitions ?? "");
  const [examples, setExamples] = useState(note?.examples ?? "");
  const [summary, setSummary] = useState(note?.summary ?? "");
  const [subjectId, setSubjectId] = useState<number | null>(note?.subjectId ?? null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><ArrowLeft className="h-5 w-5" /></button>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="flex-1 text-lg font-semibold bg-transparent border-b border-border focus:outline-none focus:border-primary py-0.5"
          placeholder="Lecture title..."
        />
        <select
          value={subjectId ?? ""}
          onChange={e => setSubjectId(e.target.value ? parseInt(e.target.value) : null)}
          className="text-xs border border-border rounded px-2 py-1 bg-background"
        >
          <option value="">No subject</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
        </select>
        <button
          onClick={() => onSave({ title, content, mainPoints, definitions, examples, summary, subjectId, noteType: "lecture" })}
          disabled={!title.trim()}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
        >
          <Save className="h-4 w-4" /> Save
        </button>
      </div>

      <div className="grid gap-4">
        {[
          { label: "📋 Overview / Introduction", value: content, set: setContent, placeholder: "Brief overview of the lecture topic..." },
          { label: "🎯 Main Points", value: mainPoints, set: setMainPoints, placeholder: "• Key point 1\n• Key point 2\n• Key point 3" },
          { label: "📖 Key Definitions", value: definitions, set: setDefinitions, placeholder: "Term: Definition\nTerm: Definition" },
          { label: "💡 Examples", value: examples, set: setExamples, placeholder: "Example 1: ...\nExample 2: ..." },
          { label: "✅ Summary", value: summary, set: setSummary, placeholder: "Summarize the key takeaways..." },
        ].map(({ label, value, set, placeholder }) => (
          <div key={label} className="space-y-1">
            <label className="text-sm font-medium text-foreground">{label}</label>
            <textarea
              value={value}
              onChange={e => set(e.target.value)}
              className="w-full p-3 border border-border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/40 text-sm font-mono leading-relaxed bg-card"
              placeholder={placeholder}
              rows={4}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── File Note Editor ──────────────────────────────────────────────────────────
function FileEditor({
  note,
  subjects,
  onSave,
  onBack,
}: {
  note?: Partial<NoteDetail>;
  subjects: Subject[];
  onSave: (data: Partial<NoteDetail>) => void;
  onBack: () => void;
}) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [subjectId, setSubjectId] = useState<number | null>(note?.subjectId ?? null);
  const [fileData, setFileData] = useState<string | null>(note?.fileData ?? null);
  const [fileName, setFileName] = useState(note?.fileName ?? null);
  const [fileType, setFileType] = useState(note?.fileType ?? null);
  const [loading, setLoading] = useState(false);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert("File too large (max 5MB)"); return; }
    setLoading(true);
    const reader = new FileReader();
    reader.onload = ev => {
      setFileData(ev.target?.result as string);
      setFileName(file.name);
      setFileType(file.type);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ""));
      setLoading(false);
    };
    reader.readAsDataURL(file);
  }

  function viewFile() {
    if (!fileData) return;
    const win = window.open();
    if (win) {
      win.document.write(`<iframe src="${fileData}" style="width:100%;height:100%;border:0;"></iframe>`);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><ArrowLeft className="h-5 w-5" /></button>
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="flex-1 text-lg font-semibold bg-transparent border-b border-border focus:outline-none focus:border-primary py-0.5"
          placeholder="Note title..."
        />
        <button
          onClick={() => onSave({ title, content, subjectId, fileData, fileName, fileType, noteType: "file" })}
          disabled={!title.trim()}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
        >
          <Save className="h-4 w-4" /> Save
        </button>
      </div>

      {/* File upload */}
      <div className="border-2 border-dashed border-border rounded-lg p-6 text-center space-y-3">
        {fileData ? (
          <div className="space-y-2">
            <div className="flex items-center justify-center gap-2 text-green-600">
              <Upload className="h-5 w-5" />
              <span className="font-medium text-sm">{fileName}</span>
            </div>
            <div className="flex justify-center gap-2">
              <button onClick={viewFile} className="px-3 py-1.5 bg-primary/10 text-primary rounded-md text-sm hover:bg-primary/20">View File</button>
              <label className="px-3 py-1.5 bg-muted rounded-md text-sm cursor-pointer hover:bg-muted/80">
                Replace <input type="file" className="hidden" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.png,.jpg" onChange={handleFile} />
              </label>
            </div>
          </div>
        ) : (
          <>
            <Upload className="h-10 w-10 mx-auto text-muted-foreground opacity-50" />
            <p className="text-sm text-muted-foreground">Upload PDF, slides, or document (max 5MB)</p>
            <label className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium cursor-pointer hover:bg-primary/90">
              {loading ? "Loading..." : "Choose File"}
              <input type="file" className="hidden" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.png,.jpg" onChange={handleFile} disabled={loading} />
            </label>
          </>
        )}
      </div>

      {/* Notes on the file */}
      <div className="space-y-1">
        <label className="text-sm font-medium">Notes on this file</label>
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          className="w-full p-3 border border-border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary/40 text-sm font-mono leading-relaxed bg-card"
          placeholder="Write your notes about this file here..."
          rows={8}
        />
      </div>

      <div>
        <label className="text-sm font-medium mr-2">Subject:</label>
        <select
          value={subjectId ?? ""}
          onChange={e => setSubjectId(e.target.value ? parseInt(e.target.value) : null)}
          className="text-sm border border-border rounded px-2 py-1 bg-background"
        >
          <option value="">No subject</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.icon} {s.name}</option>)}
        </select>
      </div>
    </div>
  );
}

// ── Note Card ──────────────────────────────────────────────────────────────────
function NoteCard({
  note,
  subjects,
  onEdit,
  onDelete,
  onToggleFav,
}: {
  note: Note;
  subjects: Subject[];
  onEdit: (note: Note) => void;
  onDelete: (id: number) => void;
  onToggleFav: (id: number, fav: boolean) => void;
}) {
  const subject = subjects.find(s => s.id === note.subjectId);
  const preview = note.content?.slice(0, 80) || note.mainPoints?.slice(0, 80) || note.summary?.slice(0, 80) || (note.hasCanvas ? "Handwritten note" : note.fileName ? `📄 ${note.fileName}` : "");

  return (
    <div className="bg-card border border-border rounded-lg p-4 space-y-2 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-base">{NOTE_TYPE_ICONS[note.noteType] ?? "📝"}</span>
            <h3 className="font-medium text-sm text-foreground truncate">{note.title}</h3>
          </div>
          {preview && <p className="text-xs text-muted-foreground line-clamp-2">{preview}</p>}
        </div>
        <button onClick={() => onToggleFav(note.id, !note.isFavorite)} className={`p-1 rounded transition-colors flex-shrink-0 ${note.isFavorite ? "text-yellow-500" : "text-muted-foreground hover:text-yellow-500"}`}>
          <Star className="h-4 w-4" fill={note.isFavorite ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {subject && (
            <span className={`text-xs px-1.5 py-0.5 rounded-full border ${SUBJECT_COLORS[subject.color] ?? "bg-gray-100 text-gray-800 border-gray-300"}`}>
              {subject.icon} {subject.name}
            </span>
          )}
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />{fmtDate(note.updatedAt)}
          </span>
        </div>
        <div className="flex gap-1">
          <button onClick={() => onEdit(note)} className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"><Edit3 className="h-3.5 w-3.5" /></button>
          <button onClick={() => { if (confirm(`Delete "${note.title}"?`)) onDelete(note.id); }} className="p-1 rounded hover:bg-red-50 text-muted-foreground hover:text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>
    </div>
  );
}

// ── Main Notes Page ──────────────────────────────────────────────────────────
export default function Notes() {
  const { student } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [view, setView] = useState<View>("dashboard");
  const [editingNote, setEditingNote] = useState<Note | NoteDetail | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [searchQ, setSearchQ] = useState("");
  const [showNewSubject, setShowNewSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectColor, setNewSubjectColor] = useState("blue");
  const [newSubjectIcon, setNewSubjectIcon] = useState("📁");
  const sid = student?.studentId ?? "";

  // ── Queries ────────────────────────────────────────────────────────────────
  const { data: notes = [] } = useQuery<Note[]>({
    queryKey: ["notes", sid],
    queryFn: () => fetch(`${BASE}/api/notes/${sid}`).then(r => r.json()),
    enabled: !!sid,
  });

  const { data: subjects = [] } = useQuery<Subject[]>({
    queryKey: ["note-subjects", sid],
    queryFn: () => fetch(`${BASE}/api/notes/subjects/${sid}`).then(r => r.json()),
    enabled: !!sid,
  });

  // Fetch full detail when editing
  const { data: noteDetail } = useQuery<NoteDetail>({
    queryKey: ["note-detail", editingNote?.id],
    queryFn: () => fetch(`${BASE}/api/notes/detail/${editingNote!.id}`).then(r => r.json()),
    enabled: !!editingNote?.id && (view === "canvas-editor" || view === "file-editor"),
  });

  // ── Mutations ──────────────────────────────────────────────────────────────
  const saveNote = useMutation({
    mutationFn: (data: Partial<NoteDetail> & { id?: number }) => {
      if (data.id) {
        return fetch(`${BASE}/api/notes/${data.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(r => r.json());
      }
      return fetch(`${BASE}/api/notes`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, studentId: sid }) }).then(r => r.json());
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notes", sid] });
      toast({ title: "Note saved!" });
      setView("all");
      setEditingNote(null);
    },
  });

  const deleteNote = useMutation({
    mutationFn: (id: number) => fetch(`${BASE}/api/notes/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["notes", sid] }); toast({ title: "Note deleted" }); },
  });

  const toggleFav = useMutation({
    mutationFn: ({ id, fav }: { id: number; fav: boolean }) =>
      fetch(`${BASE}/api/notes/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isFavorite: fav }) }).then(r => r.json()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notes", sid] }),
  });

  const createSubject = useMutation({
    mutationFn: (data: { name: string; color: string; icon: string }) =>
      fetch(`${BASE}/api/notes/subjects`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, studentId: sid }) }).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["note-subjects", sid] }); setShowNewSubject(false); setNewSubjectName(""); },
  });

  const deleteSubject = useMutation({
    mutationFn: (id: number) => fetch(`${BASE}/api/notes/subjects/${id}`, { method: "DELETE" }).then(r => r.json()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["note-subjects", sid] }),
  });

  // ── Derived data ──────────────────────────────────────────────────────────
  const favorites = useMemo(() => notes.filter(n => n.isFavorite), [notes]);
  const recentNotes = useMemo(() => [...notes].slice(0, 5), [notes]);
  const filteredNotes = useMemo(() => {
    if (!searchQ) return notes;
    const q = searchQ.toLowerCase();
    return notes.filter(n => n.title.toLowerCase().includes(q) || (n.content ?? "").toLowerCase().includes(q) || (n.mainPoints ?? "").toLowerCase().includes(q));
  }, [notes, searchQ]);

  function openEditor(note: Note) {
    setEditingNote(note);
    if (note.noteType === "handwritten") setView("canvas-editor");
    else if (note.noteType === "lecture") setView("lecture-editor");
    else if (note.noteType === "file") setView("file-editor");
    else setView("editor");
  }

  function newNote(type: string) {
    setEditingNote(null);
    if (type === "handwritten") setView("canvas-editor");
    else if (type === "lecture") setView("lecture-editor");
    else if (type === "file") setView("file-editor");
    else setView("editor");
  }

  function handleSaveText(data: Partial<Note>) {
    saveNote.mutate({ ...(editingNote ? { id: editingNote.id } : {}), ...data, noteType: "text" } as any);
  }

  function handleSaveLecture(data: Partial<Note>) {
    saveNote.mutate({ ...(editingNote ? { id: editingNote.id } : {}), ...data, noteType: "lecture" } as any);
  }

  function handleSaveCanvas(canvasData: string, title: string) {
    saveNote.mutate({ ...(editingNote ? { id: editingNote.id } : {}), title, canvasData, noteType: "handwritten" } as any);
  }

  function handleSaveFile(data: Partial<NoteDetail>) {
    saveNote.mutate({ ...(editingNote ? { id: editingNote.id } : {}), ...data } as any);
  }

  // ── Nav items ──────────────────────────────────────────────────────────────
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "all", label: "All Notes", icon: FileText },
    { id: "quick", label: "Quick Notes", icon: Zap },
    { id: "handwriting", label: "Handwriting", icon: PenTool },
    { id: "lecture", label: "Lecture Notes", icon: BookOpen },
    { id: "subjects", label: "Subjects", icon: Folder },
    { id: "favorites", label: "Favorites", icon: Star },
    { id: "search", label: "Search", icon: Search },
    { id: "files", label: "File Notes", icon: Upload },
  ] as const;

  const renderNotesList = (noteList: Note[], emptyMsg: string) => (
    noteList.length === 0
      ? <div className="text-center py-12 text-muted-foreground"><FileText className="h-10 w-10 mx-auto mb-2 opacity-30" /><p>{emptyMsg}</p></div>
      : <div className="grid gap-3 sm:grid-cols-2">{noteList.map(n => (
        <NoteCard key={n.id} note={n} subjects={subjects}
          onEdit={openEditor}
          onDelete={id => deleteNote.mutate(id)}
          onToggleFav={(id, fav) => toggleFav.mutate({ id, fav })}
        />
      ))}</div>
  );

  // ── Full-page editor views ──────────────────────────────────────────────────
  if (view === "canvas-editor") {
    return (
      <div className="h-[calc(100vh-8rem)] flex flex-col">
        <HandwritingCanvas
          initialData={noteDetail?.canvasData ?? (editingNote as NoteDetail)?.canvasData}
          noteTitle={editingNote?.title}
          onSave={handleSaveCanvas}
          onBack={() => { setView("handwriting"); setEditingNote(null); }}
        />
      </div>
    );
  }

  if (view === "editor") {
    return (
      <div className="max-w-3xl mx-auto">
        <TextEditor
          note={editingNote ?? undefined}
          subjects={subjects}
          onSave={handleSaveText}
          onBack={() => { setView("all"); setEditingNote(null); }}
        />
      </div>
    );
  }

  if (view === "lecture-editor") {
    return (
      <div className="max-w-3xl mx-auto">
        <LectureEditor
          note={editingNote ?? undefined}
          subjects={subjects}
          onSave={handleSaveLecture}
          onBack={() => { setView("lecture"); setEditingNote(null); }}
        />
      </div>
    );
  }

  if (view === "file-editor") {
    return (
      <div className="max-w-3xl mx-auto">
        <FileEditor
          note={(noteDetail ?? editingNote) as NoteDetail | undefined}
          subjects={subjects}
          onSave={handleSaveFile}
          onBack={() => { setView("files"); setEditingNote(null); }}
        />
      </div>
    );
  }

  // ── Layout with sidebar nav ────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Pencil className="h-7 w-7 text-primary" /> Notes
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">Your personal digital notebook — {notes.length} notes</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => newNote("text")} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90">
            <Plus className="h-4 w-4" /> New Note
          </button>
        </div>
      </div>

      {/* Sub-nav tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1 border-b border-border">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setView(id as View)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-md text-sm font-medium whitespace-nowrap transition-colors ${
              view === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
            {id === "favorites" && favorites.length > 0 && (
              <span className="ml-0.5 bg-yellow-400 text-yellow-900 text-xs rounded-full px-1.5">{favorites.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* ── Dashboard ─────────────────────────────────────────────────────── */}
      {view === "dashboard" && (
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Total Notes", value: notes.length, icon: "📝", color: "text-blue-600 bg-blue-50" },
              { label: "Subjects", value: subjects.length, icon: "📁", color: "text-purple-600 bg-purple-50" },
              { label: "Favorites", value: favorites.length, icon: "⭐", color: "text-yellow-600 bg-yellow-50" },
              { label: "Handwritten", value: notes.filter(n => n.noteType === "handwritten").length, icon: "✏️", color: "text-green-600 bg-green-50" },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="bg-card border border-border rounded-lg p-4">
                <div className={`inline-flex items-center justify-center w-10 h-10 rounded-lg text-xl mb-2 ${color}`}>{icon}</div>
                <p className="text-2xl font-bold">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>

          {/* Quick actions */}
          <div>
            <h2 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">Quick Actions</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "New Text Note", icon: FileText, type: "text", color: "border-blue-200 hover:bg-blue-50" },
                { label: "Handwritten", icon: PenTool, type: "handwritten", color: "border-green-200 hover:bg-green-50" },
                { label: "Lecture Note", icon: BookOpen, type: "lecture", color: "border-purple-200 hover:bg-purple-50" },
                { label: "Quick Note", icon: Zap, type: "quick", color: "border-yellow-200 hover:bg-yellow-50" },
              ].map(({ label, icon: Icon, type, color }) => (
                <button key={type} onClick={() => newNote(type)} className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 bg-card transition-colors ${color}`}>
                  <Icon className="h-6 w-6 text-primary" />
                  <span className="text-xs font-medium text-center">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Recent notes */}
          {recentNotes.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">Recent Notes</h2>
              <div className="space-y-2">
                {recentNotes.map(n => {
                  const subj = subjects.find(s => s.id === n.subjectId);
                  return (
                    <div key={n.id} className="flex items-center gap-3 p-3 bg-card border border-border rounded-lg hover:shadow-sm cursor-pointer" onClick={() => openEditor(n)}>
                      <span className="text-lg">{NOTE_TYPE_ICONS[n.noteType] ?? "📝"}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{n.title}</p>
                        <p className="text-xs text-muted-foreground">{subj ? `${subj.icon} ${subj.name} · ` : ""}{fmtDate(n.updatedAt)}</p>
                      </div>
                      {n.isFavorite && <Star className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500 flex-shrink-0" />}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Subjects overview */}
          {subjects.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">Subjects</h2>
              <div className="flex flex-wrap gap-2">
                {subjects.map(s => {
                  const count = notes.filter(n => n.subjectId === s.id).length;
                  return (
                    <button key={s.id} onClick={() => { setSelectedSubject(s); setView("subject-detail"); }}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 text-sm ${SUBJECT_COLORS[s.color] ?? "bg-gray-100 text-gray-800 border-gray-300"}`}>
                      <span>{s.icon}</span><span>{s.name}</span>
                      <span className="opacity-60">({count})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── All Notes ─────────────────────────────────────────────────────── */}
      {view === "all" && (
        <div className="space-y-4">
          <div className="flex gap-2 justify-end">
            <button onClick={() => newNote("text")} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary rounded-md text-sm font-medium hover:bg-primary/20">
              <Plus className="h-4 w-4" /> New
            </button>
          </div>
          {renderNotesList(notes, "No notes yet. Create your first note!")}
        </div>
      )}

      {/* ── Quick Notes ───────────────────────────────────────────────────── */}
      {view === "quick" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Fast notes for reminders and quick ideas</p>
            <button onClick={() => { setEditingNote({ noteType: "quick" } as Note); setView("editor"); }} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary rounded-md text-sm font-medium hover:bg-primary/20">
              <Plus className="h-4 w-4" /> Quick Note
            </button>
          </div>
          {renderNotesList(notes.filter(n => n.noteType === "quick"), "No quick notes yet.")}
        </div>
      )}

      {/* ── Handwriting ───────────────────────────────────────────────────── */}
      {view === "handwriting" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Write naturally with stylus, touch, or mouse</p>
            <button onClick={() => newNote("handwritten")} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90">
              <PenTool className="h-4 w-4" /> New Canvas
            </button>
          </div>
          {renderNotesList(notes.filter(n => n.noteType === "handwritten"), "No handwritten notes yet.")}
        </div>
      )}

      {/* ── Lecture Notes ─────────────────────────────────────────────────── */}
      {view === "lecture" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Structured lecture notes with sections</p>
            <button onClick={() => newNote("lecture")} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90">
              <BookOpen className="h-4 w-4" /> New Lecture Note
            </button>
          </div>
          {renderNotesList(notes.filter(n => n.noteType === "lecture"), "No lecture notes yet.")}
        </div>
      )}

      {/* ── File Notes ────────────────────────────────────────────────────── */}
      {view === "files" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Upload PDFs, slides, and add notes</p>
            <button onClick={() => newNote("file")} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90">
              <Upload className="h-4 w-4" /> Upload File
            </button>
          </div>
          {renderNotesList(notes.filter(n => n.noteType === "file"), "No file notes yet.")}
        </div>
      )}

      {/* ── Favorites ─────────────────────────────────────────────────────── */}
      {view === "favorites" && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Notes you've starred for quick access</p>
          {renderNotesList(favorites, "No favorites yet. Star a note to add it here.")}
        </div>
      )}

      {/* ── Search ────────────────────────────────────────────────────────── */}
      {view === "search" && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              autoFocus
              value={searchQ}
              onChange={e => setSearchQ(e.target.value)}
              placeholder="Search notes by title, content, or keywords..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          {searchQ && <p className="text-sm text-muted-foreground">{filteredNotes.length} result{filteredNotes.length !== 1 ? "s" : ""} for "{searchQ}"</p>}
          {searchQ ? renderNotesList(filteredNotes, "No notes match your search.") : (
            <div className="text-center py-12 text-muted-foreground">
              <Search className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p>Type to search your notes</p>
            </div>
          )}
        </div>
      )}

      {/* ── Subjects ──────────────────────────────────────────────────────── */}
      {view === "subjects" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Organize your notes into subject folders</p>
            <button onClick={() => setShowNewSubject(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90">
              <Plus className="h-4 w-4" /> New Subject
            </button>
          </div>

          {showNewSubject && (
            <div className="bg-card border border-border rounded-lg p-4 space-y-3">
              <h3 className="font-medium text-sm">Create Subject</h3>
              <input
                value={newSubjectName}
                onChange={e => setNewSubjectName(e.target.value)}
                placeholder="Subject name (e.g. Artificial Intelligence)"
                className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                autoFocus
              />
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">Color:</span>
                <div className="flex gap-1.5">
                  {Object.keys(SUBJECT_COLORS).map(c => (
                    <button key={c} onClick={() => setNewSubjectColor(c)}
                      className={`w-5 h-5 rounded-full border-2 ${SUBJECT_DOT[c]} ${newSubjectColor === c ? "border-foreground scale-125" : "border-transparent"}`} />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground ml-2">Icon:</span>
                <div className="flex gap-1">
                  {["📁", "📚", "💻", "🔬", "🧮", "📐", "🏛️", "🌍", "⚗️", "🎨"].map(ic => (
                    <button key={ic} onClick={() => setNewSubjectIcon(ic)}
                      className={`text-base p-0.5 rounded ${newSubjectIcon === ic ? "ring-2 ring-primary" : ""}`}>{ic}</button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { if (newSubjectName.trim()) createSubject.mutate({ name: newSubjectName, color: newSubjectColor, icon: newSubjectIcon }); }}
                  disabled={!newSubjectName.trim()}
                  className="px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 disabled:opacity-50"
                >Create</button>
                <button onClick={() => setShowNewSubject(false)} className="px-3 py-1.5 bg-muted rounded-md text-sm">Cancel</button>
              </div>
            </div>
          )}

          {subjects.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Folder className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p>No subjects yet. Create one to organize your notes.</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {subjects.map(s => {
                const count = notes.filter(n => n.subjectId === s.id).length;
                return (
                  <div key={s.id} className="bg-card border border-border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-center justify-between">
                      <button className="flex items-center gap-3 flex-1 text-left" onClick={() => { setSelectedSubject(s); setView("subject-detail"); }}>
                        <span className={`text-2xl w-10 h-10 flex items-center justify-center rounded-lg border ${SUBJECT_COLORS[s.color] ?? "bg-gray-100 border-gray-300"}`}>{s.icon}</span>
                        <div>
                          <p className="font-medium text-sm">{s.name}</p>
                          <p className="text-xs text-muted-foreground">{count} note{count !== 1 ? "s" : ""}</p>
                        </div>
                      </button>
                      <button onClick={() => { if (confirm(`Delete subject "${s.name}"?`)) deleteSubject.mutate(s.id); }}
                        className="p-1.5 rounded hover:bg-red-50 text-muted-foreground hover:text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Subject Detail ─────────────────────────────────────────────────── */}
      {view === "subject-detail" && selectedSubject && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setView("subjects")} className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"><ArrowLeft className="h-5 w-5" /></button>
            <span className="text-xl">{selectedSubject.icon}</span>
            <h2 className="text-lg font-bold">{selectedSubject.name}</h2>
          </div>
          {renderNotesList(notes.filter(n => n.subjectId === selectedSubject.id), `No notes in ${selectedSubject.name} yet.`)}
        </div>
      )}
    </div>
  );
}
