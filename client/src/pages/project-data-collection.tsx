import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatDate } from "@/lib/formatters";
import {
  ArrowLeft, Plus, FolderOpen, Send, FileText, Upload, Download,
  CheckCircle2, Clock, Eye, RotateCcw, MessageSquare, Trash2, Loader2,
  ChevronDown, ChevronUp, Paperclip, AlertCircle,
} from "lucide-react";
import { Link, useRoute } from "wouter";
import type { IntakePackage, IntakeItem, IntakeSubmission, SubmissionFile, IntakeComment, Project } from "@shared/schema";

const STATUS_CONFIG: Record<string, { color: string; icon: typeof Clock }> = {
  "Not Sent": { color: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400", icon: Clock },
  "Sent": { color: "bg-blue-500/10 text-blue-700 dark:text-blue-400", icon: Send },
  "Submitted": { color: "bg-amber-500/10 text-amber-700 dark:text-amber-400", icon: Upload },
  "Under Review": { color: "bg-purple-500/10 text-purple-700 dark:text-purple-400", icon: Eye },
  "Revision Requested": { color: "bg-red-500/10 text-red-700 dark:text-red-400", icon: RotateCcw },
  "Approved": { color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400", icon: CheckCircle2 },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG["Not Sent"];
  const Icon = cfg.icon;
  return (
    <Badge variant="secondary" className={cfg.color} data-testid={`badge-status-${status.toLowerCase().replace(/\s+/g, "-")}`}>
      <Icon className="w-3 h-3 mr-1" />{status}
    </Badge>
  );
}

function ItemRow({
  item,
  projectId,
  onRefresh,
}: {
  item: IntakeItem;
  projectId: number;
  onRefresh: () => void;
}) {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [commentOpen, setCommentOpen] = useState(false);
  const [uploadNotes, setUploadNotes] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [commentText, setCommentText] = useState("");

  const { data: submissions = [], isLoading: subsLoading } = useQuery<IntakeSubmission[]>({
    queryKey: ["/api/intake-items", item.id, "submissions"],
    queryFn: async () => {
      const res = await fetch(`/api/intake-items/${item.id}/submissions`, { credentials: "include" });
      return res.json();
    },
    enabled: expanded,
  });

  const { data: comments = [] } = useQuery<IntakeComment[]>({
    queryKey: ["/api/intake-items", item.id, "comments"],
    queryFn: async () => {
      const res = await fetch(`/api/intake-items/${item.id}/comments`, { credentials: "include" });
      return res.json();
    },
    enabled: commentOpen,
  });

  const publishMut = useMutation({
    mutationFn: () => apiRequest("POST", `/api/intake-items/${item.id}/publish`),
    onSuccess: () => { toast({ title: "Item sent to client" }); onRefresh(); },
  });

  const reviewMut = useMutation({
    mutationFn: () => apiRequest("POST", `/api/intake-items/${item.id}/review`),
    onSuccess: () => { toast({ title: "Marked under review" }); onRefresh(); },
  });

  const revisionMut = useMutation({
    mutationFn: () => apiRequest("POST", `/api/intake-items/${item.id}/request-revision`),
    onSuccess: () => { toast({ title: "Revision requested" }); onRefresh(); },
  });

  const approveMut = useMutation({
    mutationFn: () => apiRequest("POST", `/api/intake-items/${item.id}/approve`),
    onSuccess: () => { toast({ title: "Item approved" }); onRefresh(); },
  });

  const deleteMut = useMutation({
    mutationFn: () => apiRequest("DELETE", `/api/intake-items/${item.id}`),
    onSuccess: () => { toast({ title: "Item deleted" }); onRefresh(); },
  });

  const uploadMut = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      selectedFiles.forEach(f => formData.append("files", f));
      if (uploadNotes) formData.append("notes", uploadNotes);
      const res = await fetch(`/api/intake-items/${item.id}/submissions`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Files submitted" });
      setUploadOpen(false);
      setSelectedFiles([]);
      setUploadNotes("");
      onRefresh();
      queryClient.invalidateQueries({ queryKey: ["/api/intake-items", item.id, "submissions"] });
    },
  });

  const commentMut = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/intake-items/${item.id}/comments`, { body: commentText });
    },
    onSuccess: () => {
      setCommentText("");
      queryClient.invalidateQueries({ queryKey: ["/api/intake-items", item.id, "comments"] });
    },
  });

  return (
    <div className="border rounded-lg" data-testid={`intake-item-${item.id}`}>
      <div
        className="flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/50 transition-colors"
        onClick={() => setExpanded(!expanded)}
        data-testid={`toggle-item-${item.id}`}
      >
        {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-sm" data-testid={`text-item-title-${item.id}`}>{item.title}</span>
            {item.required && <Badge variant="outline" className="text-xs text-red-600 dark:text-red-400 border-red-300">Required</Badge>}
          </div>
          {item.description && <p className="text-xs text-muted-foreground mt-0.5 truncate">{item.description}</p>}
        </div>
        <StatusBadge status={item.status || "Not Sent"} />
        {item.dueDate && (
          <span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(item.dueDate)}</span>
        )}
      </div>

      {expanded && (
        <div className="border-t p-3 space-y-3 bg-muted/20">
          <div className="flex items-center gap-2 flex-wrap">
            {item.status === "Not Sent" && (
              <Button size="sm" variant="default" onClick={() => publishMut.mutate()} disabled={publishMut.isPending} data-testid={`button-publish-${item.id}`}>
                <Send className="w-3.5 h-3.5 mr-1" />Send to Client
              </Button>
            )}
            {(item.status === "Sent" || item.status === "Revision Requested") && (
              <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="default" data-testid={`button-upload-${item.id}`}>
                    <Upload className="w-3.5 h-3.5 mr-1" />Upload Submission
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Upload Files for: {item.title}</DialogTitle></DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <input
                        ref={fileRef}
                        type="file"
                        multiple
                        className="hidden"
                        onChange={e => setSelectedFiles(Array.from(e.target.files || []))}
                        data-testid={`input-file-${item.id}`}
                      />
                      <Button variant="outline" onClick={() => fileRef.current?.click()} data-testid={`button-choose-files-${item.id}`}>
                        <Paperclip className="w-3.5 h-3.5 mr-1" />Choose Files
                      </Button>
                      {selectedFiles.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {selectedFiles.map((f, i) => (
                            <div key={i} className="text-xs flex items-center gap-1">
                              <FileText className="w-3 h-3" />{f.name} ({(f.size / 1024).toFixed(1)} KB)
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <Textarea
                      placeholder="Notes (optional)"
                      value={uploadNotes}
                      onChange={e => setUploadNotes(e.target.value)}
                      data-testid={`input-upload-notes-${item.id}`}
                    />
                  </div>
                  <DialogFooter>
                    <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                    <Button
                      onClick={() => uploadMut.mutate()}
                      disabled={selectedFiles.length === 0 || uploadMut.isPending}
                      data-testid={`button-submit-upload-${item.id}`}
                    >
                      {uploadMut.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Upload className="w-3.5 h-3.5 mr-1" />}
                      Submit
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
            {item.status === "Submitted" && (
              <Button size="sm" variant="default" onClick={() => reviewMut.mutate()} disabled={reviewMut.isPending} data-testid={`button-review-${item.id}`}>
                <Eye className="w-3.5 h-3.5 mr-1" />Mark Under Review
              </Button>
            )}
            {item.status === "Under Review" && (
              <>
                <Button size="sm" variant="default" onClick={() => approveMut.mutate()} disabled={approveMut.isPending} data-testid={`button-approve-${item.id}`}>
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />Approve
                </Button>
                <Button size="sm" variant="destructive" onClick={() => revisionMut.mutate()} disabled={revisionMut.isPending} data-testid={`button-revision-${item.id}`}>
                  <RotateCcw className="w-3.5 h-3.5 mr-1" />Request Revision
                </Button>
              </>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setCommentOpen(!commentOpen)}
              data-testid={`button-comments-${item.id}`}
            >
              <MessageSquare className="w-3.5 h-3.5 mr-1" />Comments
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive"
              onClick={() => deleteMut.mutate()}
              disabled={deleteMut.isPending}
              data-testid={`button-delete-item-${item.id}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>

          {subsLoading ? (
            <Skeleton className="h-8 w-full" />
          ) : submissions.length > 0 ? (
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Submissions</h4>
              {submissions.map(sub => (
                <SubmissionRow key={sub.id} submission={sub} />
              ))}
            </div>
          ) : null}

          {commentOpen && (
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Comments</h4>
              <div className="flex gap-2">
                <Input
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  placeholder="Add a comment..."
                  className="text-sm"
                  data-testid={`input-comment-${item.id}`}
                  onKeyDown={e => { if (e.key === "Enter" && commentText.trim()) commentMut.mutate(); }}
                />
                <Button
                  size="sm"
                  onClick={() => commentMut.mutate()}
                  disabled={!commentText.trim() || commentMut.isPending}
                  data-testid={`button-add-comment-${item.id}`}
                >Send</Button>
              </div>
              {comments.map(c => (
                <div key={c.id} className="text-sm p-2 bg-background rounded border" data-testid={`comment-${c.id}`}>
                  <p>{c.body}</p>
                  <span className="text-xs text-muted-foreground">
                    {new Date(c.createdAt!).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SubmissionRow({ submission }: { submission: IntakeSubmission }) {
  const { data: files = [] } = useQuery<SubmissionFile[]>({
    queryKey: ["/api/submissions", submission.id, "files"],
    queryFn: async () => {
      const res = await fetch(`/api/submissions/${submission.id}/files`, { credentials: "include" });
      return res.json();
    },
  });

  return (
    <div className="p-2 bg-background rounded border text-sm" data-testid={`submission-${submission.id}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          Submitted {new Date(submission.submittedAt!).toLocaleString()}
        </span>
        <Badge variant="secondary" className="text-xs">{submission.status}</Badge>
      </div>
      {submission.notes && <p className="mt-1 text-xs text-muted-foreground">{submission.notes}</p>}
      {files.length > 0 && (
        <div className="mt-2 space-y-1">
          {files.map(f => (
            <a
              key={f.id}
              href={`/api/submission-files/${f.id}/download`}
              className="text-xs text-primary hover:underline flex items-center gap-1"
              data-testid={`link-download-${f.id}`}
            >
              <Download className="w-3 h-3" />{f.fileName} ({(f.fileSize / 1024).toFixed(1)} KB)
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function PackageSection({
  pkg,
  projectId,
  onRefreshAll,
}: {
  pkg: IntakePackage;
  projectId: number;
  onRefreshAll: () => void;
}) {
  const { toast } = useToast();
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newRequired, setNewRequired] = useState(true);
  const [newDueDate, setNewDueDate] = useState("");

  const { data: items = [], isLoading, refetch } = useQuery<IntakeItem[]>({
    queryKey: ["/api/intake-packages", pkg.id, "items"],
    queryFn: async () => {
      const res = await fetch(`/api/intake-packages/${pkg.id}/items`, { credentials: "include" });
      return res.json();
    },
  });

  const addItemMut = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/intake-packages/${pkg.id}/items`, {
        title: newTitle,
        description: newDesc || null,
        required: newRequired,
        dueDate: newDueDate || null,
        sortOrder: items.length,
        status: "Not Sent",
      });
    },
    onSuccess: () => {
      setNewTitle("");
      setNewDesc("");
      setNewRequired(true);
      setNewDueDate("");
      setAddItemOpen(false);
      refetch();
      toast({ title: "Item added" });
    },
  });

  const publishAllMut = useMutation({
    mutationFn: () => apiRequest("POST", `/api/intake-items/${pkg.id}/publish-all`),
    onSuccess: () => {
      toast({ title: "All unsent items published" });
      refetch();
    },
  });

  const deletePackageMut = useMutation({
    mutationFn: () => apiRequest("DELETE", `/api/intake-packages/${pkg.id}`),
    onSuccess: () => {
      toast({ title: "Package deleted" });
      onRefreshAll();
    },
  });

  const notSentCount = items.filter(i => i.status === "Not Sent").length;
  const approvedCount = items.filter(i => i.status === "Approved").length;
  const totalCount = items.length;

  const handleRefresh = () => {
    refetch();
    onRefreshAll();
  };

  return (
    <Card data-testid={`package-${pkg.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2" data-testid={`text-package-name-${pkg.id}`}>
            <FolderOpen className="w-4 h-4" />
            {pkg.name}
            <span className="text-xs font-normal text-muted-foreground">
              ({approvedCount}/{totalCount} approved)
            </span>
          </CardTitle>
          <div className="flex items-center gap-2">
            {notSentCount > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => publishAllMut.mutate()}
                disabled={publishAllMut.isPending}
                data-testid={`button-publish-all-${pkg.id}`}
              >
                <Send className="w-3.5 h-3.5 mr-1" />Send All ({notSentCount})
              </Button>
            )}
            <Dialog open={addItemOpen} onOpenChange={setAddItemOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" data-testid={`button-add-item-${pkg.id}`}>
                  <Plus className="w-3.5 h-3.5 mr-1" />Add Item
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Data Request Item</DialogTitle></DialogHeader>
                <div className="space-y-3">
                  <Input
                    placeholder="Title"
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    data-testid={`input-new-item-title-${pkg.id}`}
                  />
                  <Textarea
                    placeholder="Description (optional)"
                    value={newDesc}
                    onChange={e => setNewDesc(e.target.value)}
                    data-testid={`input-new-item-desc-${pkg.id}`}
                  />
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={newRequired}
                        onChange={e => setNewRequired(e.target.checked)}
                        data-testid={`checkbox-required-${pkg.id}`}
                      />
                      Required
                    </label>
                    <Input
                      type="date"
                      value={newDueDate}
                      onChange={e => setNewDueDate(e.target.value)}
                      className="w-auto"
                      data-testid={`input-new-item-due-${pkg.id}`}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                  <Button
                    onClick={() => addItemMut.mutate()}
                    disabled={!newTitle.trim() || addItemMut.isPending}
                    data-testid={`button-save-item-${pkg.id}`}
                  >
                    {addItemMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Add Item"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive"
              onClick={() => deletePackageMut.mutate()}
              disabled={deletePackageMut.isPending}
              data-testid={`button-delete-package-${pkg.id}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No items yet. Add your first data request item.</p>
        ) : (
          <div className="space-y-2">
            {items.map(item => (
              <ItemRow key={item.id} item={item} projectId={projectId} onRefresh={handleRefresh} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function ProjectDataCollection() {
  const [, params] = useRoute("/projects/:projectId/data-collection");
  const projectId = Number(params?.projectId);
  const { toast } = useToast();
  const [addPackageOpen, setAddPackageOpen] = useState(false);
  const [newPackageName, setNewPackageName] = useState("");

  const { data: project, isLoading: projectLoading } = useQuery<Project>({
    queryKey: ["/api/projects", projectId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}`, { credentials: "include" });
      return res.json();
    },
  });

  const { data: packages = [], isLoading: packagesLoading, refetch: refetchPackages } = useQuery<IntakePackage[]>({
    queryKey: ["/api/projects", projectId, "intake-packages"],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/intake-packages`, { credentials: "include" });
      return res.json();
    },
  });

  const initMut = useMutation({
    mutationFn: () => apiRequest("POST", `/api/projects/${projectId}/initialize-data-collection`),
    onSuccess: () => {
      toast({ title: "Data collection initialized with default packages" });
      refetchPackages();
    },
  });

  const addPackageMut = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/projects/${projectId}/intake-packages`, {
        name: newPackageName,
        sortOrder: packages.length,
        isDefault: false,
      });
    },
    onSuccess: () => {
      setNewPackageName("");
      setAddPackageOpen(false);
      refetchPackages();
      toast({ title: "Package created" });
    },
  });

  if (projectLoading || packagesLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div>
        <Link href={`/projects/${projectId}`} className="text-sm text-primary hover:underline flex items-center gap-1 mb-3" data-testid="link-back-project">
          <ArrowLeft className="w-4 h-4" />Back to Project
        </Link>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2" data-testid="text-data-collection-title">
              <FolderOpen className="w-6 h-6" />
              Data Collection
            </h1>
            {project && (
              <p className="text-sm text-muted-foreground mt-1" data-testid="text-project-name">
                {project.name}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {packages.length === 0 && (
              <Button onClick={() => initMut.mutate()} disabled={initMut.isPending} data-testid="button-initialize">
                {initMut.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <FolderOpen className="w-4 h-4 mr-1" />}
                Initialize Default Packages
              </Button>
            )}
            <Dialog open={addPackageOpen} onOpenChange={setAddPackageOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" data-testid="button-add-package">
                  <Plus className="w-4 h-4 mr-1" />Add Package
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Add Data Collection Package</DialogTitle></DialogHeader>
                <Input
                  placeholder="Package name"
                  value={newPackageName}
                  onChange={e => setNewPackageName(e.target.value)}
                  data-testid="input-new-package-name"
                />
                <DialogFooter>
                  <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                  <Button
                    onClick={() => addPackageMut.mutate()}
                    disabled={!newPackageName.trim() || addPackageMut.isPending}
                    data-testid="button-save-package"
                  >
                    {addPackageMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Create"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {packages.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FolderOpen className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No Data Collection Packages</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Initialize default packages or create a custom one to start collecting client data.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {packages.map(pkg => (
            <PackageSection
              key={pkg.id}
              pkg={pkg}
              projectId={projectId}
              onRefreshAll={refetchPackages}
            />
          ))}
        </div>
      )}
    </div>
  );
}
