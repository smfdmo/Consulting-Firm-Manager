import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatDate } from "@/lib/formatters";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ArrowLeft, Plus, FolderOpen, Send, FileText, Upload, Download,
  CheckCircle2, Clock, Eye, RotateCcw, MessageSquare, Trash2, Loader2,
  ChevronDown, ChevronUp, Paperclip, AlertCircle, User, Users, Calendar,
  BarChart3, AlertTriangle, Edit,
} from "lucide-react";
import { Link, useRoute } from "wouter";
import type { IntakePackage, IntakeItem, IntakeSubmission, SubmissionFile, IntakeComment, Project, Associate } from "@shared/schema";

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

type UserInfo = { id: number; username: string; role: string; associateId: number | null };

interface ReadinessData {
  totalItems: number;
  requiredItems: number;
  submittedCount: number;
  approvedCount: number;
  requiredSubmitted: number;
  requiredApproved: number;
  overdueCount: number;
  submittedPct: number;
  approvedPct: number;
  requiredSubmittedPct: number;
  requiredApprovedPct: number;
}

function ReadinessSummary({ projectId }: { projectId: number }) {
  const { data, isLoading, isError } = useQuery<ReadinessData>({
    queryKey: ["/api/projects", projectId, "readiness"],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}/readiness`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch readiness");
      return res.json();
    },
  });

  if (isLoading) return <Skeleton className="h-32" />;
  if (isError || !data) return null;
  if (data.totalItems === 0) return null;

  return (
    <Card data-testid="card-readiness">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <BarChart3 className="w-4 h-4" />Project Readiness
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">All Submitted</span>
              <span className="text-xs font-medium">{data.submittedPct}%</span>
            </div>
            <Progress value={data.submittedPct} className="h-2" />
            <span className="text-xs text-muted-foreground">{data.submittedCount}/{data.totalItems}</span>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">All Approved</span>
              <span className="text-xs font-medium">{data.approvedPct}%</span>
            </div>
            <Progress value={data.approvedPct} className="h-2" />
            <span className="text-xs text-muted-foreground">{data.approvedCount}/{data.totalItems}</span>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">Required Submitted</span>
              <span className="text-xs font-medium">{data.requiredSubmittedPct}%</span>
            </div>
            <Progress value={data.requiredSubmittedPct} className="h-2" />
            <span className="text-xs text-muted-foreground">{data.requiredSubmitted}/{data.requiredItems}</span>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">Required Approved</span>
              <span className="text-xs font-medium">{data.requiredApprovedPct}%</span>
            </div>
            <Progress value={data.requiredApprovedPct} className="h-2" />
            <span className="text-xs text-muted-foreground">{data.requiredApproved}/{data.requiredItems}</span>
          </div>
        </div>
        {data.overdueCount > 0 && (
          <div className="mt-3 flex items-center gap-2 text-sm text-red-600 dark:text-red-400" data-testid="text-overdue-count">
            <AlertTriangle className="w-4 h-4" />
            {data.overdueCount} overdue item{data.overdueCount > 1 ? "s" : ""}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AdminContactEntriesView({ itemId }: { itemId: number }) {
  const { data: entries = [], isLoading } = useQuery<any[]>({
    queryKey: ["admin-contact-entries", itemId],
    queryFn: async () => {
      const res = await fetch(`/api/portal/contact-entries/${itemId}`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  if (isLoading) return <Skeleton className="h-8 w-full" />;
  
  const clientEntries = entries.filter((e: any) => e.contactType === "client" || (!e.contactType));
  const incidentDataEntries = entries.filter((e: any) => e.contactType === "incident_data" || e.contactType === "data_contact");
  const gisEntries = entries.filter((e: any) => e.contactType === "gis_files");
  const totalEntries = entries.length;

  if (totalEntries === 0) {
    return (
      <div className="text-xs text-muted-foreground italic py-2" data-testid={`text-no-contacts-${itemId}`}>
        No online form entries submitted yet.
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid={`admin-contact-entries-${itemId}`}>
      <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
        <Users className="w-3.5 h-3.5" />
        Online Form Entries ({totalEntries} contact{totalEntries !== 1 ? "s" : ""})
      </h4>

      {clientEntries.length > 0 && (
        <div>
          <div className="text-[11px] font-semibold text-muted-foreground mb-1 uppercase tracking-wider">Client Contacts</div>
          <div className="border rounded overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">Name</TableHead>
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">Agency</TableHead>
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">Title/Rank</TableHead>
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">E-Mail</TableHead>
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">Office Phone</TableHead>
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">Cell Phone</TableHead>
                  <TableHead className="py-1 px-2 text-[10px] font-semibold text-center">Dropbox</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientEntries.map((entry: any) => (
                  <TableRow key={entry.id} data-testid={`admin-contact-row-${entry.id}`}>
                    <TableCell className="py-1 px-2 text-xs font-medium">{entry.name}</TableCell>
                    <TableCell className="py-1 px-2 text-xs">{entry.agency || ""}</TableCell>
                    <TableCell className="py-1 px-2 text-xs">{entry.titleRank || ""}</TableCell>
                    <TableCell className="py-1 px-2 text-xs">{entry.email || ""}</TableCell>
                    <TableCell className="py-1 px-2 text-xs">{entry.officePhone || ""}</TableCell>
                    <TableCell className="py-1 px-2 text-xs">{entry.cellPhone || ""}</TableCell>
                    <TableCell className="py-1 px-2 text-xs text-center">{entry.needsDropbox ? "X" : ""}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {incidentDataEntries.length > 0 && (
        <div>
          <div className="text-[11px] font-semibold text-muted-foreground mb-1 uppercase tracking-wider">Incident Data Contacts</div>
          <div className="border rounded overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">Name</TableHead>
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">E-Mail</TableHead>
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">Office Phone</TableHead>
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">Cell Phone</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incidentDataEntries.map((entry: any) => (
                  <TableRow key={entry.id} data-testid={`admin-data-contact-row-${entry.id}`}>
                    <TableCell className="py-1 px-2 text-xs font-medium">{entry.name}</TableCell>
                    <TableCell className="py-1 px-2 text-xs">{entry.email || ""}</TableCell>
                    <TableCell className="py-1 px-2 text-xs">{entry.officePhone || ""}</TableCell>
                    <TableCell className="py-1 px-2 text-xs">{entry.cellPhone || ""}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {gisEntries.length > 0 && (
        <div>
          <div className="text-[11px] font-semibold text-muted-foreground mb-1 uppercase tracking-wider">GIS Files Contacts</div>
          <div className="border rounded overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">Name</TableHead>
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">E-Mail</TableHead>
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">Office Phone</TableHead>
                  <TableHead className="py-1 px-2 text-[10px] font-semibold">Cell Phone</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {gisEntries.map((entry: any) => (
                  <TableRow key={entry.id} data-testid={`admin-gis-contact-row-${entry.id}`}>
                    <TableCell className="py-1 px-2 text-xs font-medium">{entry.name}</TableCell>
                    <TableCell className="py-1 px-2 text-xs">{entry.email || ""}</TableCell>
                    <TableCell className="py-1 px-2 text-xs">{entry.officePhone || ""}</TableCell>
                    <TableCell className="py-1 px-2 text-xs">{entry.cellPhone || ""}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}

function ItemRow({
  item,
  projectId,
  onRefresh,
  associates,
  users,
}: {
  item: IntakeItem;
  projectId: number;
  onRefresh: () => void;
  associates: Associate[];
  users: UserInfo[];
}) {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [commentOpen, setCommentOpen] = useState(false);
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [uploadNotes, setUploadNotes] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [commentText, setCommentText] = useState("");
  const [revisionComment, setRevisionComment] = useState("");
  const [editDueDate, setEditDueDate] = useState(item.dueDate || "");
  const [editInternalUser, setEditInternalUser] = useState(String(item.assignedInternalUserId || ""));
  const [editClientUser, setEditClientUser] = useState(String(item.assignedClientUserId || ""));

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
    mutationFn: () => apiRequest("POST", `/api/intake-items/${item.id}/request-revision`, { comment: revisionComment }),
    onSuccess: () => {
      toast({ title: "Revision requested" });
      setRevisionOpen(false);
      setRevisionComment("");
      onRefresh();
      queryClient.invalidateQueries({ queryKey: ["/api/intake-items", item.id, "comments"] });
    },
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

  const editMut = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", `/api/intake-items/${item.id}`, {
        dueDate: editDueDate || null,
        assignedInternalUserId: editInternalUser && editInternalUser !== "none" ? Number(editInternalUser) : null,
        assignedClientUserId: editClientUser && editClientUser !== "none" ? Number(editClientUser) : null,
      });
    },
    onSuccess: () => {
      toast({ title: "Item updated" });
      setEditOpen(false);
      onRefresh();
    },
  });

  const internalUser = users.find(u => u.id === item.assignedInternalUserId);
  const clientUser = users.find(u => u.id === item.assignedClientUserId);
  const isOverdue = item.dueDate && new Date(item.dueDate + "T23:59:59") < new Date() && item.status !== "Approved";

  return (
    <div className={`border rounded-lg ${isOverdue ? "border-red-300 dark:border-red-800" : ""}`} data-testid={`intake-item-${item.id}`}>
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
            {(item.itemType === "both" || item.itemType === "online_form") && <Badge variant="outline" className="text-xs text-blue-600 dark:text-blue-400 border-blue-300">Online Form</Badge>}
            {isOverdue && <Badge variant="outline" className="text-xs text-red-600 dark:text-red-400 border-red-400"><AlertTriangle className="w-3 h-3 mr-0.5" />Overdue</Badge>}
          </div>
          {item.description && <p className="text-xs text-muted-foreground mt-0.5 truncate">{item.description}</p>}
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            {internalUser && (
              <span className="text-xs text-muted-foreground flex items-center gap-1" data-testid={`text-internal-owner-${item.id}`}>
                <User className="w-3 h-3" />Staff: {internalUser.username}
              </span>
            )}
            {clientUser && (
              <span className="text-xs text-muted-foreground flex items-center gap-1" data-testid={`text-client-owner-${item.id}`}>
                <Users className="w-3 h-3" />Client: {clientUser.username}
              </span>
            )}
            {item.dueDate && (
              <span className={`text-xs flex items-center gap-1 ${isOverdue ? "text-red-600 dark:text-red-400 font-medium" : "text-muted-foreground"}`}>
                <Calendar className="w-3 h-3" />{formatDate(item.dueDate)}
              </span>
            )}
          </div>
        </div>
        <StatusBadge status={item.status || "Not Sent"} />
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
                <Dialog open={revisionOpen} onOpenChange={setRevisionOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="destructive" data-testid={`button-revision-${item.id}`}>
                      <RotateCcw className="w-3.5 h-3.5 mr-1" />Request Revision
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Request Revision: {item.title}</DialogTitle></DialogHeader>
                    <Textarea
                      placeholder="Describe what needs to be revised..."
                      value={revisionComment}
                      onChange={e => setRevisionComment(e.target.value)}
                      rows={4}
                      data-testid={`input-revision-comment-${item.id}`}
                    />
                    <DialogFooter>
                      <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                      <Button
                        variant="destructive"
                        onClick={() => revisionMut.mutate()}
                        disabled={!revisionComment.trim() || revisionMut.isPending}
                        data-testid={`button-submit-revision-${item.id}`}
                      >
                        {revisionMut.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <RotateCcw className="w-3.5 h-3.5 mr-1" />}
                        Request Revision
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </>
            )}
            <Dialog open={editOpen} onOpenChange={(open) => {
              setEditOpen(open);
              if (open) {
                setEditDueDate(item.dueDate || "");
                setEditInternalUser(String(item.assignedInternalUserId || ""));
                setEditClientUser(String(item.assignedClientUserId || ""));
              }
            }}>
              <DialogTrigger asChild>
                <Button size="sm" variant="ghost" data-testid={`button-edit-item-${item.id}`}>
                  <Edit className="w-3.5 h-3.5 mr-1" />Edit
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Edit: {item.title}</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-1 block">Due Date</label>
                    <Input
                      type="date"
                      value={editDueDate}
                      onChange={e => setEditDueDate(e.target.value)}
                      data-testid={`input-edit-due-${item.id}`}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">Internal Owner (Staff)</label>
                    <Select value={editInternalUser} onValueChange={setEditInternalUser}>
                      <SelectTrigger data-testid={`select-internal-owner-${item.id}`}>
                        <SelectValue placeholder="Select staff member..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {users.filter(u => u.role === "admin").map(u => (
                          <SelectItem key={u.id} value={String(u.id)}>{u.username}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">Client Owner</label>
                    <Select value={editClientUser} onValueChange={setEditClientUser}>
                      <SelectTrigger data-testid={`select-client-owner-${item.id}`}>
                        <SelectValue placeholder="Select client contact..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {users.map(u => (
                          <SelectItem key={u.id} value={String(u.id)}>{u.username}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                  <Button
                    onClick={() => editMut.mutate()}
                    disabled={editMut.isPending}
                    data-testid={`button-save-edit-${item.id}`}
                  >
                    {editMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Changes"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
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
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Submission History ({submissions.length} version{submissions.length > 1 ? "s" : ""})
              </h4>
              {submissions.map((sub, idx) => (
                <SubmissionRow key={sub.id} submission={sub} version={submissions.length - idx} />
              ))}
            </div>
          ) : null}

          {(item.itemType === "both" || item.itemType === "online_form") && (
            <AdminContactEntriesView itemId={item.id} />
          )}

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
                <div key={c.id} className={`text-sm p-2 rounded border ${c.body.startsWith("[Revision Request]") ? "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900" : "bg-background"}`} data-testid={`comment-${c.id}`}>
                  <p className={c.body.startsWith("[Revision Request]") ? "text-red-700 dark:text-red-400" : ""}>{c.body}</p>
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

function SubmissionRow({ submission, version }: { submission: IntakeSubmission; version: number }) {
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
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">v{version}</Badge>
          <span className="text-xs text-muted-foreground">
            {new Date(submission.submittedAt!).toLocaleString()}
          </span>
        </div>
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
  associates,
  users,
}: {
  pkg: IntakePackage;
  projectId: number;
  onRefreshAll: () => void;
  associates: Associate[];
  users: UserInfo[];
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
  const overdueCount = items.filter(i => i.dueDate && new Date(i.dueDate + "T23:59:59") < new Date() && i.status !== "Approved").length;

  const handleRefresh = () => {
    refetch();
    onRefreshAll();
    queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "readiness"] });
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
            {overdueCount > 0 && (
              <Badge variant="outline" className="text-xs text-red-600 dark:text-red-400 border-red-300">
                <AlertTriangle className="w-3 h-3 mr-0.5" />{overdueCount} overdue
              </Badge>
            )}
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
              <ItemRow key={item.id} item={item} projectId={projectId} onRefresh={handleRefresh} associates={associates} users={users} />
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

  const { data: associates = [] } = useQuery<Associate[]>({
    queryKey: ["/api/associates"],
  });

  const { data: users = [] } = useQuery<UserInfo[]>({
    queryKey: ["/api/users"],
    queryFn: async () => {
      const res = await fetch("/api/users", { credentials: "include" });
      return res.json();
    },
  });

  const initMut = useMutation({
    mutationFn: () => apiRequest("POST", `/api/projects/${projectId}/initialize-data-collection`),
    onSuccess: () => {
      toast({ title: "Data collection initialized and sent to client" });
      refetchPackages();
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "readiness"] });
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
                Initialize & Send to Client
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

      {packages.length > 0 && <ReadinessSummary projectId={projectId} />}

      {packages.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FolderOpen className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No Data Collection Packages</h3>
            <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">
              Initialize default packages to create a <strong>"Start Here"</strong> section with key documents and a <strong>"Data Tables to be Completed"</strong> section with operational data requests.
            </p>
            <Button size="lg" onClick={() => initMut.mutate()} disabled={initMut.isPending} data-testid="button-initialize-center">
              {initMut.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <FolderOpen className="w-5 h-5 mr-2" />}
              Initialize & Send to Client
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {packages.map(pkg => (
            <PackageSection
              key={pkg.id}
              pkg={pkg}
              projectId={projectId}
              onRefreshAll={() => {
                refetchPackages();
                queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "readiness"] });
              }}
              associates={associates}
              users={users}
            />
          ))}
        </div>
      )}
    </div>
  );
}
