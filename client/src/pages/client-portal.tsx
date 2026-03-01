import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { FolderKanban, FileText, CreditCard, Users, DollarSign, AlertCircle, Eye, ArrowLeft, Upload, FolderOpen, Paperclip, Loader2, CheckCircle2, Send, RotateCcw, Clock, Download, UserPlus, Plus, Trash2, Edit2, X, Check } from "lucide-react";
import spsLogo from "@assets/fulllogo_transparent_nobuffer_copy_1772211201266.png";
import { formatCurrency, formatDate, getStatusColor } from "@/lib/formatters";
import { useRoute } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import type { IntakeItem } from "@shared/schema";

function PortalSkeleton() {
  return (
    <div className="min-h-screen bg-background p-6 space-y-6 max-w-5xl mx-auto">
      <Skeleton className="h-10 w-64" />
      <div className="grid grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20" />)}
      </div>
      <Skeleton className="h-48" />
      <Skeleton className="h-48" />
    </div>
  );
}

const INTAKE_STATUS_CONFIG: Record<string, { color: string; icon: typeof Clock }> = {
  "Sent": { color: "bg-blue-500/10 text-blue-700 dark:text-blue-400", icon: Send },
  "Submitted": { color: "bg-amber-500/10 text-amber-700 dark:text-amber-400", icon: Upload },
  "Under Review": { color: "bg-purple-500/10 text-purple-700 dark:text-purple-400", icon: Eye },
  "Revision Requested": { color: "bg-red-500/10 text-red-700 dark:text-red-400", icon: RotateCcw },
  "Approved": { color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400", icon: CheckCircle2 },
};

function PortalDataCollection({ clientId, isPreview, token }: { clientId: number; isPreview?: boolean; token?: string }) {
  const apiBase = isPreview
    ? `/api/portal/preview/${clientId}/data-collection`
    : token
      ? `/api/portal/${token}/data-collection`
      : "";

  const { data: dcData = [], isLoading } = useQuery<any[]>({
    queryKey: ["portal-data-collection", clientId || token],
    queryFn: async () => {
      const res = await fetch(apiBase, { credentials: "include" });
      return res.json();
    },
    enabled: !!apiBase,
  });

  if (isLoading) return <Skeleton className="h-48" />;
  if (dcData.length === 0) {
    if (isPreview) {
      return (
        <Card data-testid="card-portal-data-collection-empty">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FolderOpen className="w-4 h-4" />
              Data Collection Requests
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-center py-6">
              <FolderOpen className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground mb-1">No data collection items are visible to this client yet.</p>
              <p className="text-xs text-muted-foreground">
                Go to the project's Data Collection page, initialize packages, and click <strong>"Send All"</strong> to make items visible here.
              </p>
            </div>
          </CardContent>
        </Card>
      );
    }
    return null;
  }

  const totalItems = dcData.reduce((acc: number, g: any) => acc + g.items.length, 0);
  const completedItems = dcData.reduce((acc: number, g: any) => acc + g.items.filter((i: any) => i.status === "Approved").length, 0);
  const needsAction = dcData.reduce((acc: number, g: any) => acc + g.items.filter((i: any) => i.status === "Sent" || i.status === "Revision Requested").length, 0);

  return (
    <div className="space-y-6" data-testid="card-portal-data-collection">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FolderOpen className="w-4 h-4" />
            Data Collection Requests
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-sm text-muted-foreground mb-4">
            Please review the items below and upload the requested documents or complete the required information. Items marked as <span className="text-red-600 dark:text-red-400 font-medium">Required</span> must be submitted.
          </p>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="text-center p-3 rounded-lg bg-muted/50">
              <p className="text-2xl font-semibold" data-testid="text-portal-total-items">{totalItems}</p>
              <p className="text-xs text-muted-foreground">Total Requested</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20">
              <p className="text-2xl font-semibold text-amber-700 dark:text-amber-400" data-testid="text-portal-needs-action">{needsAction}</p>
              <p className="text-xs text-muted-foreground">Needs Your Action</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/20">
              <p className="text-2xl font-semibold text-emerald-700 dark:text-emerald-400" data-testid="text-portal-completed">{completedItems}</p>
              <p className="text-xs text-muted-foreground">Approved</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {dcData.map((group: any) => (
        <Card key={`${group.project.id}-${group.package.id}`} data-testid={`portal-package-${group.package.id}`}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <FolderOpen className="w-4 h-4" />
                {group.package.name}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-xs">
                  {group.items.filter((i: any) => i.status === "Approved").length}/{group.items.length} complete
                </Badge>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">{group.project.name}</p>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {group.items.map((item: any) => (
              <PortalItemRow key={item.id} item={item} />
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ContactEntryTable({ itemId, canEdit }: { itemId: number; canEdit: boolean }) {
  const { toast } = useToast();
  const [addingEntry, setAddingEntry] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", agency: "", titleRank: "", email: "", officePhone: "", cellPhone: "", needsDropbox: false, contactType: "client" });

  const { data: entries = [], isLoading } = useQuery<any[]>({
    queryKey: ["portal-contact-entries", itemId],
    queryFn: async () => {
      const res = await fetch(`/api/portal/contact-entries/${itemId}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMut = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`/api/portal/contact-entries/${itemId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal-contact-entries", itemId] });
      resetForm();
      toast({ title: "Contact added" });
    },
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const res = await fetch(`/api/portal/contact-entries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal-contact-entries", itemId] });
      setEditId(null);
      resetForm();
    },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/portal/contact-entries/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["portal-contact-entries", itemId] });
      toast({ title: "Contact removed" });
    },
  });

  function resetForm() {
    setForm({ name: "", agency: "", titleRank: "", email: "", officePhone: "", cellPhone: "", needsDropbox: false, contactType: "client" });
    setAddingEntry(false);
  }

  function startEdit(entry: any) {
    setEditId(entry.id);
    setForm({
      name: entry.name || "",
      agency: entry.agency || "",
      titleRank: entry.titleRank || "",
      email: entry.email || "",
      officePhone: entry.officePhone || "",
      cellPhone: entry.cellPhone || "",
      needsDropbox: entry.needsDropbox || false,
      contactType: entry.contactType || "client",
    });
  }

  function formatPhone(val: string): string {
    const digits = val.replace(/\D/g, "").slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  const clientEntries = entries.filter((e: any) => e.contactType !== "data_contact");
  const dataEntries = entries.filter((e: any) => e.contactType === "data_contact");

  if (isLoading) return <Skeleton className="h-24 w-full" />;

  return (
    <div className="space-y-4" data-testid="contact-entry-table">
      <div>
        <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
          <Users className="w-4 h-4" />Client Contacts
          <Badge variant="secondary" className="text-xs">{clientEntries.length}</Badge>
        </h4>
        {clientEntries.length > 0 && (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead className="py-2">Name</TableHead>
                  <TableHead className="py-2">Agency</TableHead>
                  <TableHead className="py-2">Title/Rank</TableHead>
                  <TableHead className="py-2">Email</TableHead>
                  <TableHead className="py-2">Office Phone</TableHead>
                  <TableHead className="py-2">Cell Phone</TableHead>
                  <TableHead className="py-2 w-12">Dropbox</TableHead>
                  {canEdit && <TableHead className="py-2 w-16"></TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientEntries.map((entry: any) => (
                  <TableRow key={entry.id} data-testid={`contact-row-${entry.id}`}>
                    {editId === entry.id ? (
                      <>
                        <TableCell className="py-1"><Input className="h-7 text-xs" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} data-testid="input-edit-contact-name" /></TableCell>
                        <TableCell className="py-1"><Input className="h-7 text-xs" value={form.agency} onChange={e => setForm(p => ({ ...p, agency: e.target.value }))} /></TableCell>
                        <TableCell className="py-1"><Input className="h-7 text-xs" value={form.titleRank} onChange={e => setForm(p => ({ ...p, titleRank: e.target.value }))} /></TableCell>
                        <TableCell className="py-1"><Input className="h-7 text-xs" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} /></TableCell>
                        <TableCell className="py-1"><Input className="h-7 text-xs" value={form.officePhone} onChange={e => setForm(p => ({ ...p, officePhone: formatPhone(e.target.value) }))} /></TableCell>
                        <TableCell className="py-1"><Input className="h-7 text-xs" value={form.cellPhone} onChange={e => setForm(p => ({ ...p, cellPhone: formatPhone(e.target.value) }))} /></TableCell>
                        <TableCell className="py-1 text-center"><Checkbox checked={form.needsDropbox} onCheckedChange={v => setForm(p => ({ ...p, needsDropbox: !!v }))} /></TableCell>
                        <TableCell className="py-1">
                          <div className="flex gap-1">
                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => updateMut.mutate({ id: entry.id, data: form })} data-testid="button-save-edit"><Check className="w-3 h-3" /></Button>
                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => { setEditId(null); resetForm(); }}><X className="w-3 h-3" /></Button>
                          </div>
                        </TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell className="py-1.5 text-xs font-medium">{entry.name}</TableCell>
                        <TableCell className="py-1.5 text-xs">{entry.agency || "—"}</TableCell>
                        <TableCell className="py-1.5 text-xs">{entry.titleRank || "—"}</TableCell>
                        <TableCell className="py-1.5 text-xs">{entry.email || "—"}</TableCell>
                        <TableCell className="py-1.5 text-xs">{entry.officePhone || "—"}</TableCell>
                        <TableCell className="py-1.5 text-xs">{entry.cellPhone || "—"}</TableCell>
                        <TableCell className="py-1.5 text-xs text-center">{entry.needsDropbox ? "X" : ""}</TableCell>
                        {canEdit && (
                          <TableCell className="py-1.5">
                            <div className="flex gap-1">
                              <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => startEdit(entry)} data-testid={`button-edit-contact-${entry.id}`}><Edit2 className="w-3 h-3" /></Button>
                              <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive" onClick={() => deleteMut.mutate(entry.id)} data-testid={`button-delete-contact-${entry.id}`}><Trash2 className="w-3 h-3" /></Button>
                            </div>
                          </TableCell>
                        )}
                      </>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {dataEntries.length > 0 && (
        <div>
          <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
            <FileText className="w-4 h-4" />Incident Data & GIS Contacts
            <Badge variant="secondary" className="text-xs">{dataEntries.length}</Badge>
          </h4>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead className="py-2">Name</TableHead>
                  <TableHead className="py-2">Role</TableHead>
                  <TableHead className="py-2">Email</TableHead>
                  <TableHead className="py-2">Phone</TableHead>
                  {canEdit && <TableHead className="py-2 w-16"></TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataEntries.map((entry: any) => (
                  <TableRow key={entry.id} data-testid={`data-contact-row-${entry.id}`}>
                    <TableCell className="py-1.5 text-xs font-medium">{entry.name}</TableCell>
                    <TableCell className="py-1.5 text-xs">{entry.titleRank || "—"}</TableCell>
                    <TableCell className="py-1.5 text-xs">{entry.email || "—"}</TableCell>
                    <TableCell className="py-1.5 text-xs">{entry.officePhone || entry.cellPhone || "—"}</TableCell>
                    {canEdit && (
                      <TableCell className="py-1.5">
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => startEdit(entry)}><Edit2 className="w-3 h-3" /></Button>
                          <Button size="icon" variant="ghost" className="h-6 w-6 text-destructive" onClick={() => deleteMut.mutate(entry.id)}><Trash2 className="w-3 h-3" /></Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {canEdit && !addingEntry && (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => { setForm(p => ({ ...p, contactType: "client" })); setAddingEntry(true); }} data-testid="button-add-contact">
            <Plus className="w-3.5 h-3.5 mr-1" />Add Contact
          </Button>
          <Button size="sm" variant="outline" onClick={() => { setForm(p => ({ ...p, contactType: "data_contact" })); setAddingEntry(true); }} data-testid="button-add-data-contact">
            <Plus className="w-3.5 h-3.5 mr-1" />Add Data Contact
          </Button>
        </div>
      )}

      {addingEntry && (
        <div className="border rounded-lg p-3 bg-muted/30 space-y-3" data-testid="add-contact-form">
          <h4 className="text-sm font-medium">{form.contactType === "data_contact" ? "Add Data Contact" : "Add Contact"}</h4>
          <div className="grid grid-cols-2 gap-2">
            <Input placeholder="Name *" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="h-8 text-sm" data-testid="input-contact-name" />
            <Input placeholder="Agency" value={form.agency} onChange={e => setForm(p => ({ ...p, agency: e.target.value }))} className="h-8 text-sm" data-testid="input-contact-agency" />
            <Input placeholder="Title/Rank" value={form.titleRank} onChange={e => setForm(p => ({ ...p, titleRank: e.target.value }))} className="h-8 text-sm" data-testid="input-contact-title" />
            <Input placeholder="Email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} className="h-8 text-sm" data-testid="input-contact-email" />
            <Input placeholder="Office Phone" value={form.officePhone} onChange={e => setForm(p => ({ ...p, officePhone: formatPhone(e.target.value) }))} className="h-8 text-sm" data-testid="input-contact-office" />
            <Input placeholder="Cell Phone" value={form.cellPhone} onChange={e => setForm(p => ({ ...p, cellPhone: formatPhone(e.target.value) }))} className="h-8 text-sm" data-testid="input-contact-cell" />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox id="dropbox" checked={form.needsDropbox} onCheckedChange={v => setForm(p => ({ ...p, needsDropbox: !!v }))} />
            <label htmlFor="dropbox" className="text-xs">Needs Dropbox access</label>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => createMut.mutate(form)} disabled={!form.name || createMut.isPending} data-testid="button-save-contact">
              {createMut.isPending ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Check className="w-3 h-3 mr-1" />}Save
            </Button>
            <Button size="sm" variant="outline" onClick={resetForm} data-testid="button-cancel-contact">Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function PortalItemRow({ item }: { item: any }) {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [contactFormOpen, setContactFormOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadNotes, setUploadNotes] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const cfg = INTAKE_STATUS_CONFIG[item.status || "Sent"] || INTAKE_STATUS_CONFIG["Sent"];
  const StatusIcon = cfg.icon;
  const hasOnlineForm = item.itemType === "both" || item.itemType === "online_form";
  const hasTemplate = !!item.templateUrl;
  const hasFileUpload = item.itemType !== "online_form";

  const uploadMut = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      selectedFiles.forEach(f => formData.append("files", f));
      if (uploadNotes) formData.append("notes", uploadNotes);
      const res = await fetch(`/api/portal/submit/${item.id}`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Submitted successfully!" });
      setUploadOpen(false);
      setSelectedFiles([]);
      setUploadNotes("");
      queryClient.invalidateQueries({ queryKey: ["portal-data-collection"] });
    },
    onError: () => {
      toast({ title: "Upload failed", description: "Please try again.", variant: "destructive" });
    },
  });

  const canUpload = item.status === "Sent" || item.status === "Revision Requested";
  const submissions = item.submissions || [];
  const comments = item.comments || [];
  const revisionComments = comments.filter((c: any) => c.body?.startsWith("[Revision Request]"));
  const isOverdue = item.dueDate && new Date(item.dueDate + "T23:59:59") < new Date() && item.status !== "Approved";

  return (
    <div className={`border rounded-lg transition-colors ${canUpload ? "border-amber-200 dark:border-amber-900/50 bg-amber-50/30 dark:bg-amber-950/10" : ""} ${item.status === "Approved" ? "border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-950/10" : ""} ${isOverdue ? "border-red-300 dark:border-red-800" : ""}`} data-testid={`portal-item-${item.id}`}>
      <div
        className="flex items-center gap-3 p-3 cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={() => setExpanded(!expanded)}
        data-testid={`portal-toggle-item-${item.id}`}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium">{item.title}</span>
            {item.required && <Badge variant="outline" className="text-xs text-red-600 dark:text-red-400 border-red-300">Required</Badge>}
            {isOverdue && <Badge variant="outline" className="text-xs text-red-600 dark:text-red-400 border-red-400">Overdue</Badge>}
            {hasOnlineForm && <Badge variant="outline" className="text-xs text-blue-600 dark:text-blue-400 border-blue-300">Online Form</Badge>}
          </div>
          {item.description && <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>}
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            {item.dueDate && (
              <span className={`text-xs flex items-center gap-1 ${isOverdue ? "text-red-600 dark:text-red-400 font-medium" : "text-muted-foreground"}`}>
                <Clock className="w-3 h-3" />Due: {formatDate(item.dueDate)}
              </span>
            )}
            {submissions.length > 0 && (
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <FileText className="w-3 h-3" />{submissions.length} submission{submissions.length > 1 ? "s" : ""}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Badge variant="secondary" className={cfg.color}>
            <StatusIcon className="w-3 h-3 mr-1" />{item.status}
          </Badge>
          {hasTemplate && canUpload && (
            <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); window.open(item.templateUrl, "_blank"); }} data-testid={`button-portal-download-${item.id}`}>
              <Download className="w-3.5 h-3.5 mr-1" />Template
            </Button>
          )}
          {hasOnlineForm && canUpload && (
            <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setContactFormOpen(true); setExpanded(true); }} data-testid={`button-portal-online-${item.id}`}>
              <UserPlus className="w-3.5 h-3.5 mr-1" />Enter Online
            </Button>
          )}
          {hasFileUpload && canUpload && (
            <Button size="sm" onClick={(e) => { e.stopPropagation(); setUploadOpen(true); }} data-testid={`button-portal-upload-${item.id}`}>
              <Upload className="w-3.5 h-3.5 mr-1" />Upload
            </Button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="border-t p-3 space-y-3 bg-muted/10">
          {item.status === "Revision Requested" && revisionComments.length > 0 && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900" data-testid={`portal-revision-note-${item.id}`}>
              <p className="text-xs font-medium text-red-700 dark:text-red-400 mb-1">Revision Requested:</p>
              <p className="text-sm text-red-700 dark:text-red-400">
                {revisionComments[revisionComments.length - 1].body.replace("[Revision Request] ", "")}
              </p>
            </div>
          )}

          {hasOnlineForm && (
            <ContactEntryTable itemId={item.id} canEdit={canUpload} />
          )}

          {submissions.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Previous Submissions</h4>
              {submissions.map((sub: any, idx: number) => (
                <div key={sub.id} className="p-2 rounded border bg-background text-sm" data-testid={`portal-submission-${sub.id}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">v{submissions.length - idx}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(sub.submittedAt).toLocaleString()}
                      </span>
                    </div>
                    <Badge variant="secondary" className="text-xs">{sub.status}</Badge>
                  </div>
                  {sub.notes && <p className="text-xs text-muted-foreground mt-1">{sub.notes}</p>}
                  {sub.files && sub.files.length > 0 && (
                    <div className="mt-1 space-y-0.5">
                      {sub.files.map((f: any) => (
                        <div key={f.id} className="text-xs text-muted-foreground flex items-center gap-1">
                          <Paperclip className="w-3 h-3" />{f.fileName} ({(f.fileSize / 1024).toFixed(1)} KB)
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {submissions.length === 0 && !hasOnlineForm && canUpload && (
            <p className="text-sm text-muted-foreground text-center py-2">
              No submissions yet. Click <strong>Upload</strong> to submit your documents.
            </p>
          )}

          {item.status === "Approved" && (
            <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />This item has been reviewed and approved.
            </div>
          )}
        </div>
      )}

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Submit: {item.title}</DialogTitle></DialogHeader>
          {item.description && (
            <p className="text-sm text-muted-foreground">{item.description}</p>
          )}
          {hasTemplate && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900">
              <Download className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <div className="flex-1">
                <p className="text-sm font-medium text-blue-700 dark:text-blue-400">Fillable template available</p>
                <p className="text-xs text-blue-600 dark:text-blue-400">Download, fill out, and upload the completed form.</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => window.open(item.templateUrl, "_blank")} data-testid={`button-dialog-download-${item.id}`}>
                <Download className="w-3.5 h-3.5 mr-1" />Download
              </Button>
            </div>
          )}
          <div className="space-y-4">
            <div>
              <input
                ref={fileRef}
                type="file"
                multiple
                className="hidden"
                onChange={e => setSelectedFiles(Array.from(e.target.files || []))}
                data-testid={`input-portal-file-${item.id}`}
              />
              <Button variant="outline" onClick={() => fileRef.current?.click()} className="w-full h-20 border-dashed" data-testid={`button-portal-choose-${item.id}`}>
                <div className="flex flex-col items-center gap-1">
                  <Paperclip className="w-5 h-5" />
                  <span className="text-sm">Click to choose files</span>
                </div>
              </Button>
              {selectedFiles.length > 0 && (
                <div className="mt-2 space-y-1">
                  {selectedFiles.map((f, i) => (
                    <div key={i} className="text-xs flex items-center gap-1 p-1.5 rounded bg-muted">
                      <FileText className="w-3 h-3" />{f.name} ({(f.size / 1024).toFixed(1)} KB)
                    </div>
                  ))}
                </div>
              )}
            </div>
            <Textarea
              placeholder="Add notes about this submission (optional)"
              value={uploadNotes}
              onChange={e => setUploadNotes(e.target.value)}
              data-testid={`input-portal-notes-${item.id}`}
            />
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button
              onClick={() => uploadMut.mutate()}
              disabled={selectedFiles.length === 0 || uploadMut.isPending}
              data-testid={`button-portal-submit-${item.id}`}
            >
              {uploadMut.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Upload className="w-3.5 h-3.5 mr-1" />}
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PortalContent({ data, isViewingAs, onExitViewAs, portalToken }: { data: any; isViewingAs?: boolean; onExitViewAs?: () => void; portalToken?: string }) {
  const { client, projects, invoices: clientInvoices, payments, contacts, summary } = data;

  return (
    <div className="min-h-screen bg-background">
      {isViewingAs && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 px-6 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400">
            <Eye className="w-4 h-4" />
            <span>Viewing client portal as <strong>{client.name}</strong></span>
          </div>
          <Button variant="outline" size="sm" onClick={onExitViewAs} className="h-7 text-xs" data-testid="button-exit-client-view">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />Back to Admin
          </Button>
        </div>
      )}

      <header className="border-b bg-card">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-3">
          <img src={spsLogo} alt="SPS" className="h-14 object-contain" data-testid="img-portal-logo" />
          <div className="h-8 w-px bg-border" />
          <div>
            <h1 className="text-lg font-semibold" data-testid="text-portal-client-name">{client.name}</h1>
            <p className="text-xs text-muted-foreground">Client Portal · Strategic Public Safety Solutions</p>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-md bg-blue-100 dark:bg-blue-900/30">
                <DollarSign className="w-5 h-5 text-blue-700 dark:text-blue-300" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Invoiced</p>
                <p className="text-lg font-semibold" data-testid="text-total-invoiced">{formatCurrency(String(summary.totalInvoiced))}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-md bg-green-100 dark:bg-green-900/30">
                <CreditCard className="w-5 h-5 text-green-700 dark:text-green-300" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Paid</p>
                <p className="text-lg font-semibold" data-testid="text-total-paid">{formatCurrency(String(summary.totalPaid))}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-md bg-amber-100 dark:bg-amber-900/30">
                <DollarSign className="w-5 h-5 text-amber-700 dark:text-amber-300" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Outstanding</p>
                <p className="text-lg font-semibold" data-testid="text-outstanding">{formatCurrency(String(summary.outstanding))}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card data-testid="card-portal-projects">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FolderKanban className="w-4 h-4" />
              Projects
              <Badge variant="secondary" className="ml-auto">{projects.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {projects.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No projects yet</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Start</TableHead>
                    <TableHead>End</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {projects.map((p: any) => (
                    <TableRow key={p.id} data-testid={`portal-project-${p.id}`}>
                      <TableCell>
                        <p className="font-medium text-sm">{p.name}</p>
                        {p.description && <p className="text-xs text-muted-foreground line-clamp-1">{p.description}</p>}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`text-xs ${getStatusColor(p.status || "pipeline")}`}>{p.status}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">{p.startDate ? formatDate(p.startDate) : "-"}</TableCell>
                      <TableCell className="text-sm">{p.endDate ? formatDate(p.endDate) : "Ongoing"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <PortalDataCollection clientId={client.id} isPreview={isViewingAs} token={portalToken} />

        <Card data-testid="card-portal-invoices">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Invoices
              <Badge variant="secondary" className="ml-auto">{clientInvoices.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {clientInvoices.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No invoices yet</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clientInvoices.map((inv: any) => (
                    <TableRow key={inv.id} data-testid={`portal-invoice-${inv.id}`}>
                      <TableCell className="font-medium text-sm">{inv.invoiceNumber}</TableCell>
                      <TableCell className="text-sm">{formatDate(inv.date)}</TableCell>
                      <TableCell className="text-sm">{inv.dueDate ? formatDate(inv.dueDate) : "-"}</TableCell>
                      <TableCell className="text-sm font-medium">{formatCurrency(inv.total)}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`text-xs ${getStatusColor(inv.status || "draft")}`}>{inv.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card data-testid="card-portal-payments">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CreditCard className="w-4 h-4" />
              Payment History
              <Badge variant="secondary" className="ml-auto">{payments.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {payments.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No payments recorded</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((p: any) => (
                    <TableRow key={p.id} data-testid={`portal-payment-${p.id}`}>
                      <TableCell className="text-sm">{formatDate(p.date)}</TableCell>
                      <TableCell className="text-sm font-medium">{formatCurrency(p.amount)}</TableCell>
                      <TableCell className="text-sm capitalize">{p.method || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {contacts.length > 0 && (
          <Card data-testid="card-portal-contacts">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4" />
                Your Contacts at SPS
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {contacts.map((c: any) => (
                  <div key={c.id} className="p-3 rounded-md border" data-testid={`portal-contact-${c.id}`}>
                    <p className="text-sm font-medium">{c.name}</p>
                    {c.title && <p className="text-xs text-muted-foreground">{c.title}</p>}
                    {c.email && <p className="text-xs text-muted-foreground">{c.email}</p>}
                    {c.phone && <p className="text-xs text-muted-foreground">{c.phone}</p>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <footer className="text-center text-xs text-muted-foreground py-4 border-t">
          Strategic Public Safety Solutions LLC · Client Portal
        </footer>
      </div>
    </div>
  );
}

export function ClientPortalPreview({ clientId, onExit }: { clientId: number; onExit: () => void }) {
  const { data, isLoading, isError } = useQuery<any>({
    queryKey: ["/api/portal/preview", clientId],
    staleTime: 0,
  });

  if (isLoading) return <PortalSkeleton />;

  if (isError || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Portal Data Unavailable</h2>
            <p className="text-muted-foreground mb-4">Could not load portal data for this client.</p>
            <Button variant="outline" onClick={onExit}>Back to Admin</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <PortalContent data={data} isViewingAs onExitViewAs={onExit} portalToken={undefined} />;
}

export default function ClientPortal() {
  const [, params] = useRoute("/portal/:token");
  const token = params?.token;

  const { data, isLoading, isError } = useQuery<any>({
    queryKey: ["/api/portal", token],
    queryFn: async () => {
      const res = await fetch(`/api/portal/${token}`);
      if (!res.ok) throw new Error("Invalid portal link");
      return res.json();
    },
    enabled: !!token,
  });

  if (isLoading) return <PortalSkeleton />;

  if (isError || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2" data-testid="text-portal-error">Portal Unavailable</h2>
            <p className="text-muted-foreground">This portal link is invalid or has been revoked. Please contact your account manager for a new link.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <PortalContent data={data} portalToken={token} />;
}
