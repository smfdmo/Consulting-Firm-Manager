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
import { FolderKanban, FileText, CreditCard, Users, DollarSign, AlertCircle, Eye, ArrowLeft, Upload, FolderOpen, Paperclip, Loader2, CheckCircle2, Send, RotateCcw, Clock } from "lucide-react";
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
  if (dcData.length === 0) return null;

  return (
    <Card data-testid="card-portal-data-collection">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <FolderOpen className="w-4 h-4" />
          Data Collection
          <Badge variant="secondary" className="ml-auto">
            {dcData.reduce((acc: number, g: any) => acc + g.items.length, 0)} items
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0 space-y-4">
        {dcData.map((group: any) => (
          <div key={`${group.project.id}-${group.package.id}`} className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{group.project.name}</span>
              <span className="text-xs text-muted-foreground">· {group.package.name}</span>
            </div>
            {group.items.map((item: IntakeItem) => (
              <PortalItemRow key={item.id} item={item} />
            ))}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function PortalItemRow({ item }: { item: IntakeItem }) {
  const { toast } = useToast();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadNotes, setUploadNotes] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const cfg = INTAKE_STATUS_CONFIG[item.status || "Sent"] || INTAKE_STATUS_CONFIG["Sent"];
  const StatusIcon = cfg.icon;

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
      toast({ title: "Files submitted successfully" });
      setUploadOpen(false);
      setSelectedFiles([]);
      setUploadNotes("");
      queryClient.invalidateQueries({ queryKey: ["portal-data-collection"] });
    },
  });

  const canUpload = item.status === "Sent" || item.status === "Revision Requested";

  return (
    <div className="flex items-center justify-between p-3 border rounded-lg" data-testid={`portal-item-${item.id}`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{item.title}</span>
          {item.required && <Badge variant="outline" className="text-xs text-red-600 dark:text-red-400 border-red-300">Required</Badge>}
        </div>
        {item.description && <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>}
        {item.dueDate && <p className="text-xs text-muted-foreground mt-0.5">Due: {formatDate(item.dueDate)}</p>}
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className={cfg.color}>
          <StatusIcon className="w-3 h-3 mr-1" />{item.status}
        </Badge>
        {canUpload && (
          <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
            <DialogTrigger asChild>
              <Button size="sm" data-testid={`button-portal-upload-${item.id}`}>
                <Upload className="w-3.5 h-3.5 mr-1" />Upload
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Submit: {item.title}</DialogTitle></DialogHeader>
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
                  <Button variant="outline" onClick={() => fileRef.current?.click()} data-testid={`button-portal-choose-${item.id}`}>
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
        )}
      </div>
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

        <PortalDataCollection clientId={client.id} isPreview={isViewingAs} token={portalToken} />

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
