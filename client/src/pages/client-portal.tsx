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
              <p className="text-xs text-muted-foreground">Go to the project's Data Collection page and click "Initialize &amp; Send to Client" to make items visible here.</p>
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

function InlineEditableRow({ entry, onSave, onDelete, canEdit, columns }: {
  entry: any;
  onSave: (id: number, data: any) => void;
  onDelete: (id: number) => void;
  canEdit: boolean;
  columns: { key: string; placeholder: string; type?: string }[];
}) {
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState<Record<string, any>>({});

  function formatPhone(val: string): string {
    const digits = val.replace(/\D/g, "").slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  function startEdit() {
    const vals: Record<string, any> = {};
    columns.forEach(c => { vals[c.key] = entry[c.key] || ""; });
    vals.needsDropbox = entry.needsDropbox || false;
    setValues(vals);
    setEditing(true);
  }

  if (editing) {
    return (
      <TableRow className="bg-primary/5" data-testid={`contact-row-editing-${entry.id}`}>
        {columns.map(col => (
          <TableCell key={col.key} className="py-0.5 px-1">
            <Input
              className="h-7 text-xs border-primary/30 focus:border-primary rounded-sm"
              value={values[col.key] || ""}
              onChange={e => {
                const val = col.type === "phone" ? formatPhone(e.target.value) : e.target.value;
                setValues(p => ({ ...p, [col.key]: val }));
              }}
              data-testid={`input-edit-${col.key}-${entry.id}`}
            />
          </TableCell>
        ))}
        {columns.some(c => c.key === "name" && columns.length >= 5) && (
          <TableCell className="py-0.5 px-1 text-center">
            <Checkbox checked={values.needsDropbox || false} onCheckedChange={v => setValues(p => ({ ...p, needsDropbox: !!v }))} data-testid={`checkbox-dropbox-edit-${entry.id}`} />
          </TableCell>
        )}
        <TableCell className="py-0.5 px-1">
          <div className="flex gap-0.5">
            <Button size="icon" variant="ghost" className="h-6 w-6 text-primary hover:text-primary" onClick={() => { onSave(entry.id, values); setEditing(false); }} data-testid={`button-save-edit-${entry.id}`}>
              <Check className="w-3 h-3" />
            </Button>
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setEditing(false)} data-testid={`button-cancel-edit-${entry.id}`}>
              <X className="w-3 h-3" />
            </Button>
          </div>
        </TableCell>
      </TableRow>
    );
  }

  return (
    <TableRow className="hover:bg-muted/50 group" data-testid={`contact-row-${entry.id}`}>
      {columns.map(col => (
        <TableCell key={col.key} className="py-1.5 px-2 text-xs border-r border-border/50 last:border-r-0" onDoubleClick={() => canEdit && startEdit()}>
          {col.key === "name" ? <span className="font-medium">{entry[col.key] || ""}</span> : (entry[col.key] || "")}
        </TableCell>
      ))}
      {columns.some(c => c.key === "name" && columns.length >= 5) && (
        <TableCell className="py-1.5 px-2 text-xs text-center border-r border-border/50" onDoubleClick={() => canEdit && startEdit()}>
          {entry.needsDropbox ? "X" : ""}
        </TableCell>
      )}
      <TableCell className="py-1.5 px-1 w-16">
        {canEdit && (
          <div className="flex gap-0.5 invisible group-hover:visible">
            <Button size="icon" variant="ghost" className="h-5 w-5" onClick={startEdit} data-testid={`button-edit-contact-${entry.id}`}>
              <Edit2 className="w-3 h-3" />
            </Button>
            <Button size="icon" variant="ghost" className="h-5 w-5 text-destructive" onClick={() => onDelete(entry.id)} data-testid={`button-delete-contact-${entry.id}`}>
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        )}
      </TableCell>
    </TableRow>
  );
}

function InlineNewRow({ columns, onSave, onCancel, showDropbox }: {
  columns: { key: string; placeholder: string; type?: string }[];
  onSave: (data: Record<string, any>) => void;
  onCancel: () => void;
  showDropbox?: boolean;
}) {
  const [values, setValues] = useState<Record<string, any>>(() => {
    const v: Record<string, any> = {};
    columns.forEach(c => { v[c.key] = ""; });
    v.needsDropbox = false;
    return v;
  });

  function formatPhone(val: string): string {
    const digits = val.replace(/\D/g, "").slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  return (
    <TableRow className="bg-green-500/5 border-t-2 border-green-500/20" data-testid="new-contact-row">
      {columns.map(col => (
        <TableCell key={col.key} className="py-0.5 px-1">
          <Input
            className="h-7 text-xs border-green-500/30 focus:border-green-500 rounded-sm"
            placeholder={col.placeholder}
            value={values[col.key] || ""}
            onChange={e => {
              const val = col.type === "phone" ? formatPhone(e.target.value) : e.target.value;
              setValues(p => ({ ...p, [col.key]: val }));
            }}
            onKeyDown={e => { if (e.key === "Enter" && values.name) onSave(values); if (e.key === "Escape") onCancel(); }}
            data-testid={`input-contact-${col.key}`}
          />
        </TableCell>
      ))}
      {showDropbox && (
        <TableCell className="py-0.5 px-1 text-center">
          <Checkbox checked={values.needsDropbox || false} onCheckedChange={v => setValues(p => ({ ...p, needsDropbox: !!v }))} data-testid="checkbox-dropbox-new" />
        </TableCell>
      )}
      <TableCell className="py-0.5 px-1">
        <div className="flex gap-0.5">
          <Button size="icon" variant="ghost" className="h-6 w-6 text-green-600 hover:text-green-700" onClick={() => values.name && onSave(values)} disabled={!values.name} data-testid="button-save-contact">
            <Check className="w-3 h-3" />
          </Button>
          <Button size="icon" variant="ghost" className="h-6 w-6" onClick={onCancel} data-testid="button-cancel-contact">
            <X className="w-3 h-3" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function ContactEntryTable({ itemId, canEdit }: { itemId: number; canEdit: boolean }) {
  const { toast } = useToast();
  const [addingType, setAddingType] = useState<string | null>(null);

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
      setAddingType(null);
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

  const clientEntries = entries.filter((e: any) => e.contactType === "client" || (!e.contactType));
  const incidentDataEntries = entries.filter((e: any) => e.contactType === "incident_data");
  const gisEntries = entries.filter((e: any) => e.contactType === "gis_files");
  const legacyDataEntries = entries.filter((e: any) => e.contactType === "data_contact");

  const clientColumns = [
    { key: "name", placeholder: "Name" },
    { key: "agency", placeholder: "Agency" },
    { key: "titleRank", placeholder: "Title/Rank" },
    { key: "email", placeholder: "E-Mail" },
    { key: "officePhone", placeholder: "Office Phone", type: "phone" },
    { key: "cellPhone", placeholder: "Cell Phone", type: "phone" },
  ];

  const dataColumns = [
    { key: "name", placeholder: "Name" },
    { key: "email", placeholder: "E-Mail" },
    { key: "officePhone", placeholder: "Office Phone", type: "phone" },
    { key: "cellPhone", placeholder: "Cell Phone", type: "phone" },
  ];

  if (isLoading) return <Skeleton className="h-24 w-full" />;

  return (
    <div className="space-y-0 border rounded-lg overflow-hidden" data-testid="contact-entry-table">
      <div className="bg-primary/10 dark:bg-primary/20 px-4 py-2 border-b">
        <h3 className="text-sm font-semibold tracking-wide">Contact Information</h3>
        {canEdit && <p className="text-[10px] text-muted-foreground mt-0.5">Double-click any row to edit. Press Enter to save new entries.</p>}
      </div>

      <div>
        <div className="bg-muted/60 dark:bg-muted/30 px-4 py-1.5 border-b flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider">Client Contacts</span>
          {canEdit && (
            <Button size="sm" variant="ghost" className="h-6 text-xs px-2" onClick={() => setAddingType("client")} data-testid="button-add-contact">
              <Plus className="w-3 h-3 mr-1" />Add Row
            </Button>
          )}
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[15%]">Name</TableHead>
                <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[14%]">Agency</TableHead>
                <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[13%]">Title/Rank</TableHead>
                <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[18%]">E-Mail</TableHead>
                <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[13%]">Office Phone</TableHead>
                <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[13%]">Cell Phone</TableHead>
                <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[6%] text-center">Dropbox*</TableHead>
                <TableHead className="py-1.5 px-1 w-16"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientEntries.map((entry: any) => (
                <InlineEditableRow
                  key={entry.id}
                  entry={entry}
                  onSave={(id, data) => updateMut.mutate({ id, data })}
                  onDelete={(id) => deleteMut.mutate(id)}
                  canEdit={canEdit}
                  columns={clientColumns}
                />
              ))}
              {clientEntries.length === 0 && addingType !== "client" && (
                <TableRow>
                  <TableCell colSpan={8} className="py-3 text-center text-xs text-muted-foreground italic">
                    {canEdit ? 'Click "Add Row" to add contacts' : "No contacts entered yet"}
                  </TableCell>
                </TableRow>
              )}
              {addingType === "client" && (
                <InlineNewRow
                  columns={clientColumns}
                  showDropbox
                  onSave={(data) => createMut.mutate({ ...data, contactType: "client" })}
                  onCancel={() => setAddingType(null)}
                />
              )}
            </TableBody>
          </Table>
        </div>
        <div className="px-4 py-1 border-t bg-muted/20">
          <p className="text-[10px] text-muted-foreground italic">*Place an "X" for those who will need access to the Dropbox folder</p>
        </div>
      </div>

      <div className="border-t-2 border-primary/20">
        <div className="bg-muted/60 dark:bg-muted/30 px-4 py-1.5 border-b flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider">Incident Data & GIS Files Contacts</span>
        </div>

        <div>
          <div className="px-4 py-1 bg-muted/20 border-b flex items-center justify-between">
            <span className="text-[11px] font-medium">Incident Data</span>
            {canEdit && (
              <Button size="sm" variant="ghost" className="h-5 text-[10px] px-2" onClick={() => setAddingType("incident_data")} data-testid="button-add-incident-data">
                <Plus className="w-3 h-3 mr-0.5" />Add
              </Button>
            )}
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[25%]">Name</TableHead>
                  <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[30%]">E-Mail</TableHead>
                  <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[20%]">Office Phone</TableHead>
                  <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[20%]">Cell Phone</TableHead>
                  <TableHead className="py-1.5 px-1 w-16"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...incidentDataEntries, ...legacyDataEntries].map((entry: any) => (
                  <InlineEditableRow
                    key={entry.id}
                    entry={entry}
                    onSave={(id, data) => updateMut.mutate({ id, data })}
                    onDelete={(id) => deleteMut.mutate(id)}
                    canEdit={canEdit}
                    columns={dataColumns}
                  />
                ))}
                {incidentDataEntries.length === 0 && legacyDataEntries.length === 0 && addingType !== "incident_data" && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-2 text-center text-xs text-muted-foreground italic">
                      {canEdit ? 'Click "Add" to add incident data contacts' : "No contacts entered yet"}
                    </TableCell>
                  </TableRow>
                )}
                {addingType === "incident_data" && (
                  <InlineNewRow
                    columns={dataColumns}
                    onSave={(data) => createMut.mutate({ ...data, contactType: "incident_data" })}
                    onCancel={() => setAddingType(null)}
                  />
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="border-t">
          <div className="px-4 py-1 bg-muted/20 border-b flex items-center justify-between">
            <span className="text-[11px] font-medium">GIS Files</span>
            {canEdit && (
              <Button size="sm" variant="ghost" className="h-5 text-[10px] px-2" onClick={() => setAddingType("gis_files")} data-testid="button-add-gis">
                <Plus className="w-3 h-3 mr-0.5" />Add
              </Button>
            )}
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[25%]">Name</TableHead>
                  <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[30%]">E-Mail</TableHead>
                  <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[20%]">Office Phone</TableHead>
                  <TableHead className="py-1.5 px-2 text-[11px] font-semibold border-r border-border/50 w-[20%]">Cell Phone</TableHead>
                  <TableHead className="py-1.5 px-1 w-16"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {gisEntries.map((entry: any) => (
                  <InlineEditableRow
                    key={entry.id}
                    entry={entry}
                    onSave={(id, data) => updateMut.mutate({ id, data })}
                    onDelete={(id) => deleteMut.mutate(id)}
                    canEdit={canEdit}
                    columns={dataColumns}
                  />
                ))}
                {gisEntries.length === 0 && addingType !== "gis_files" && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-2 text-center text-xs text-muted-foreground italic">
                      {canEdit ? 'Click "Add" to add GIS contacts' : "No contacts entered yet"}
                    </TableCell>
                  </TableRow>
                )}
                {addingType === "gis_files" && (
                  <InlineNewRow
                    columns={dataColumns}
                    onSave={(data) => createMut.mutate({ ...data, contactType: "gis_files" })}
                    onCancel={() => setAddingType(null)}
                  />
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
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
