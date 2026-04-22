import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, apiPut, apiDelete, getToken } from "@/lib/api";
import { CrudTable } from "@/components/crud-table";
import { Modal, Field, Input, Textarea, Select, FormActions } from "@/components/modal";
import { Upload, FileText, CheckCircle, AlertCircle, X } from "lucide-react";

type RagDoc = {
  id: number; title: string; content: string; category: string | null;
  tags: string | null; language: string | null; isActive: boolean | null; updatedAt: string | null;
};

const CATS = ["University Policy","Academic Rules","Student Services","Campus Info","Financial","Admission","General"].map(v => ({ value: v, label: v }));
const LANGS = [{ value: "en", label: "English" }, { value: "ar", label: "Arabic / العربية" }];
const empty = (): Omit<RagDoc, "id"> => ({ title: "", content: "", category: null, tags: null, language: "en", isActive: true, updatedAt: null });

type UploadState = "idle" | "uploading" | "success" | "error";

interface UploadForm {
  title: string;
  category: string;
  tags: string;
  language: string;
  file: File | null;
}

export default function RagPage() {
  const qc = useQueryClient();
  const [modal, setModal] = useState<{ mode: "add" | "edit"; data: Omit<RagDoc, "id"> & { id?: number } } | null>(null);
  const [uploadModal, setUploadModal] = useState(false);
  const [uploadForm, setUploadForm] = useState<UploadForm>({ title: "", category: "", tags: "", language: "", file: null });
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [uploadResult, setUploadResult] = useState<{ charCount?: number; error?: string; detectedLang?: string } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data = [], isLoading } = useQuery<RagDoc[]>({
    queryKey: ["admin-rag"],
    queryFn: () => apiGet("/admin/rag"),
  });

  const saveMut = useMutation({
    mutationFn: (d: typeof modal) => d?.mode === "add" ? apiPost("/admin/rag", d.data) : apiPut(`/admin/rag/${d?.data.id}`, d?.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-rag"] }); setModal(null); },
  });

  const delMut = useMutation({
    mutationFn: (row: RagDoc) => apiDelete(`/admin/rag/${row.id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-rag"] }),
  });

  const set = (k: string, v: unknown) => setModal(m => m && ({ ...m, data: { ...m.data, [k]: v } }));
  const setUF = (k: keyof UploadForm, v: string | File | null) => setUploadForm(p => ({ ...p, [k]: v }));

  const handleFile = useCallback((file: File) => {
    setUploadForm(p => ({ ...p, file, title: p.title || file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ") }));
    setUploadState("idle");
    setUploadResult(null);
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleUploadSubmit = async () => {
    if (!uploadForm.file) return;
    setUploadState("uploading");
    setUploadResult(null);

    const fd = new FormData();
    fd.append("file", uploadForm.file);
    if (uploadForm.title) fd.append("title", uploadForm.title);
    if (uploadForm.category) fd.append("category", uploadForm.category);
    if (uploadForm.tags) fd.append("tags", uploadForm.tags);
    if (uploadForm.language) fd.append("language", uploadForm.language);

    try {
      const token = getToken();
      const res = await fetch("/api/admin/rag/upload", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      const data = await res.json() as { charCount?: number; error?: string; language?: string };
      if (!res.ok) {
        setUploadState("error");
        setUploadResult({ error: data.error ?? "Upload failed" });
      } else {
        setUploadState("success");
        setUploadResult({ charCount: data.charCount, detectedLang: data.language ?? "en" });
        qc.invalidateQueries({ queryKey: ["admin-rag"] });
      }
    } catch {
      setUploadState("error");
      setUploadResult({ error: "Network error. Please try again." });
    }
  };

  const closeUploadModal = () => {
    setUploadModal(false);
    setUploadForm({ title: "", category: "", tags: "", language: "", file: null });
    setUploadState("idle");
    setUploadResult(null);
  };

  const ACCEPT = ".txt,.md,.pdf,.doc,.docx";

  function fileIcon(name: string) {
    const ext = name.split(".").pop()?.toLowerCase();
    if (ext === "pdf") return <span className="text-red-500 font-bold text-xs">PDF</span>;
    if (ext === "docx" || ext === "doc") return <span className="text-blue-500 font-bold text-xs">DOCX</span>;
    return <span className="text-gray-500 font-bold text-xs">TXT</span>;
  }

  function LangBadge({ lang }: { lang: string | null }) {
    if (lang === "ar") return (
      <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-700 flex items-center gap-1">
        <span>🇸🇦</span> عربي
      </span>
    );
    return (
      <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700 flex items-center gap-1">
        <span>🇬🇧</span> EN
      </span>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5 px-2 py-1 bg-blue-50 rounded-md border border-blue-100">
            <span>🇬🇧</span> English: {data.filter(d => d.language !== "ar").length} docs
          </span>
          <span className="flex items-center gap-1.5 px-2 py-1 bg-emerald-50 rounded-md border border-emerald-100">
            <span>🇸🇦</span> Arabic: {data.filter(d => d.language === "ar").length} docs
          </span>
        </div>
        <button
          onClick={() => setUploadModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 transition-colors shadow-sm"
        >
          <Upload className="h-4 w-4" />
          Upload Document
        </button>
      </div>

      <CrudTable
        title="AI Knowledge Base (RAG Documents)"
        data={data}
        isLoading={isLoading}
        onAdd={() => setModal({ mode: "add", data: empty() })}
        onEdit={row => setModal({ mode: "edit", data: { ...row } })}
        onDelete={row => delMut.mutate(row)}
        addLabel="Write Manually"
        searchKeys={["title", "category", "tags"]}
        columns={[
          { key: "title", label: "Title", render: v => <span className="font-medium">{String(v)}</span> },
          { key: "language", label: "Language", render: (_, row) => <LangBadge lang={(row as RagDoc).language} /> },
          { key: "category", label: "Category", render: v => v ? <span className="px-2 py-0.5 bg-violet-100 text-violet-700 rounded text-xs">{String(v)}</span> : "—" },
          { key: "tags", label: "Tags", render: v => v ? <span className="text-xs text-muted-foreground">{String(v)}</span> : "—" },
          { key: "isActive", label: "Status", render: v => <span className={`px-2 py-0.5 rounded text-xs ${v ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>{v ? "Active" : "Inactive"}</span> },
          { key: "content", label: "Preview", render: (v, row) => <span className={`text-muted-foreground line-clamp-2 text-xs ${(row as RagDoc).language === "ar" ? "text-right font-[Tahoma,Arial]" : ""}`}>{String(v).slice(0, 100)}…</span> },
        ]}
      />

      {/* Manual Write Modal */}
      {modal && (
        <Modal title={modal.mode === "add" ? "Write AI Document" : "Edit AI Document"} onClose={() => setModal(null)} wide>
          <form onSubmit={e => { e.preventDefault(); saveMut.mutate(modal); }} className="space-y-4">
            <Field label="Title" required><Input required value={modal.data.title} onChange={e => set("title", e.target.value)} placeholder="e.g. KFU Graduation Requirements" /></Field>
            <div className="grid grid-cols-3 gap-4">
              <Field label="Language">
                <Select value={modal.data.language ?? "en"} onChange={e => set("language", e.target.value)} options={LANGS} />
              </Field>
              <Field label="Category"><Select value={modal.data.category ?? ""} onChange={e => set("category", e.target.value)} options={CATS} /></Field>
              <Field label="Tags (comma-separated)"><Input value={modal.data.tags ?? ""} onChange={e => set("tags", e.target.value)} placeholder="graduation, credits, policy" /></Field>
            </div>
            <Field label="Content" required>
              <Textarea
                required
                autoResize
                value={modal.data.content}
                onChange={e => set("content", e.target.value)}
                placeholder={modal.data.language === "ar"
                  ? "الصق محتوى الوثيقة هنا. سيستخدمه المساعد الذكي للإجابة على أسئلة الطلاب."
                  : "Paste the full document or knowledge content here. This will be used by the AI chatbot to answer student questions."}
                style={{
                  minHeight: "260px",
                  lineHeight: "1.6",
                  ...(modal.data.language === "ar" ? { direction: "rtl", fontFamily: "Tahoma, Arial, sans-serif" } : {}),
                }}
              />
            </Field>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="active" checked={!!modal.data.isActive} onChange={e => set("isActive", e.target.checked)} className="rounded" />
              <label htmlFor="active" className="text-sm font-medium">Active (used by AI chatbot)</label>
            </div>
            <FormActions onCancel={() => setModal(null)} isLoading={saveMut.isPending} />
          </form>
        </Modal>
      )}

      {/* Upload File Modal */}
      {uploadModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div>
                <h2 className="text-lg font-semibold">Upload Document</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Supports PDF, DOCX, TXT, and Markdown — Arabic & English</p>
              </div>
              <button onClick={closeUploadModal} className="text-muted-foreground hover:text-foreground transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-5">
              {/* Drop zone */}
              <div
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  dragOver ? "border-violet-400 bg-violet-50" : uploadForm.file ? "border-green-400 bg-green-50" : "border-border hover:border-violet-300 hover:bg-violet-50/50"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPT}
                  className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
                />
                {uploadForm.file ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                      <FileText className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-sm flex items-center gap-1.5 justify-center">
                        {fileIcon(uploadForm.file.name)}
                        {uploadForm.file.name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {(uploadForm.file.size / 1024).toFixed(1)} KB · Click to change
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-violet-100 flex items-center justify-center">
                      <Upload className="h-6 w-6 text-violet-600" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Drop file here or click to browse</p>
                      <p className="text-xs text-muted-foreground mt-1">PDF · DOCX · TXT · Markdown — Max 20 MB</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Arabic (PDF/DOCX) and English files both supported</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Fields */}
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium block mb-1">Title <span className="text-muted-foreground font-normal">(optional — auto-filled from filename)</span></label>
                  <input
                    type="text"
                    value={uploadForm.title}
                    onChange={e => setUF("title", e.target.value)}
                    placeholder="e.g. KFU Academic Regulations 2024"
                    className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-sm font-medium block mb-1">Language</label>
                    <select
                      value={uploadForm.language}
                      onChange={e => setUF("language", e.target.value)}
                      className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400"
                    >
                      <option value="">Auto-detect</option>
                      <option value="en">English</option>
                      <option value="ar">Arabic / عربي</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium block mb-1">Category</label>
                    <select
                      value={uploadForm.category}
                      onChange={e => setUF("category", e.target.value)}
                      className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400"
                    >
                      <option value="">— Select —</option>
                      {CATS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium block mb-1">Tags</label>
                    <input
                      type="text"
                      value={uploadForm.tags}
                      onChange={e => setUF("tags", e.target.value)}
                      placeholder="policy, rules, 2024"
                      className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-400"
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  💡 Language is auto-detected from content. Override only if needed.
                </p>
              </div>

              {/* Result feedback */}
              {uploadState === "success" && uploadResult && (
                <div className="flex items-start gap-3 p-3 rounded-lg bg-green-50 border border-green-200">
                  <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-green-800">Document uploaded successfully!</p>
                    <p className="text-xs text-green-700 mt-0.5">
                      {uploadResult.charCount?.toLocaleString()} characters extracted · Language: {uploadResult.detectedLang === "ar" ? "Arabic (عربي) 🇸🇦" : "English 🇬🇧"}
                    </p>
                  </div>
                </div>
              )}
              {uploadState === "error" && uploadResult && (
                <div className="flex items-start gap-3 p-3 rounded-lg bg-red-50 border border-red-200">
                  <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700">{uploadResult.error}</p>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-border flex items-center justify-between">
              {uploadState === "success" ? (
                <>
                  <button onClick={() => { setUploadForm({ title: "", category: "", tags: "", language: "", file: null }); setUploadState("idle"); setUploadResult(null); }} className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted transition-colors">
                    Upload Another
                  </button>
                  <button onClick={closeUploadModal} className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
                    Done
                  </button>
                </>
              ) : (
                <>
                  <button onClick={closeUploadModal} className="px-4 py-2 text-sm border border-border rounded-lg hover:bg-muted transition-colors">
                    Cancel
                  </button>
                  <button
                    onClick={handleUploadSubmit}
                    disabled={!uploadForm.file || uploadState === "uploading"}
                    className="flex items-center gap-2 px-5 py-2 text-sm bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                  >
                    {uploadState === "uploading" ? (
                      <><span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing...</>
                    ) : (
                      <><Upload className="h-4 w-4" /> Upload & Extract</>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
