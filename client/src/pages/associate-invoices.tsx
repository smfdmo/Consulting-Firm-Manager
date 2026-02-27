import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, FileInput, Search, Trash2, Pencil, DollarSign, CheckCircle, Clock } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/formatters";
import type { AssociateInvoice, Associate, Project } from "@shared/schema";

const invoiceFormSchema = z.object({
  associateId: z.string().min(1, "Associate is required"),
  projectId: z.string().optional().default(""),
  invoiceNumber: z.string().optional().default(""),
  date: z.string().min(1, "Date is required"),
  amount: z.string().min(1, "Amount is required"),
  description: z.string().optional().default(""),
  status: z.string().default("pending"),
  paidDate: z.string().optional().default(""),
  notes: z.string().optional().default(""),
});

type InvoiceFormValues = z.infer<typeof invoiceFormSchema>;

function InvoiceForm({ invoice, associates, projects, onSuccess }: {
  invoice?: AssociateInvoice | null;
  associates: Associate[];
  projects: Project[];
  onSuccess: () => void;
}) {
  const { toast } = useToast();

  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      associateId: invoice ? String(invoice.associateId) : "",
      projectId: invoice?.projectId ? String(invoice.projectId) : "",
      invoiceNumber: invoice?.invoiceNumber || "",
      date: invoice?.date || new Date().toISOString().split("T")[0],
      amount: invoice?.amount || "",
      description: invoice?.description || "",
      status: invoice?.status || "pending",
      paidDate: invoice?.paidDate || "",
      notes: invoice?.notes || "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest(
      invoice ? "PATCH" : "POST",
      invoice ? `/api/associate-invoices/${invoice.id}` : "/api/associate-invoices",
      data
    ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associate-invoices"] });
      onSuccess();
      toast({ title: invoice ? "Invoice updated" : "Invoice recorded" });
    },
  });

  function onSubmit(values: InvoiceFormValues) {
    createMutation.mutate({
      ...values,
      associateId: parseInt(values.associateId),
      projectId: values.projectId && values.projectId !== "none" ? parseInt(values.projectId) : null,
      paidDate: values.paidDate || null,
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="associateId" render={({ field }) => (
          <FormItem>
            <FormLabel>Associate</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <FormControl><SelectTrigger data-testid="select-invoice-associate"><SelectValue placeholder="Select associate" /></SelectTrigger></FormControl>
              <SelectContent>
                {associates.map(a => <SelectItem key={a.id} value={String(a.id)}>{a.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="projectId" render={({ field }) => (
          <FormItem>
            <FormLabel>Project (optional)</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <FormControl><SelectTrigger data-testid="select-invoice-project"><SelectValue placeholder="Select project" /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem value="none">No project</SelectItem>
                {projects.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="invoiceNumber" render={({ field }) => (
            <FormItem><FormLabel>Invoice #</FormLabel><FormControl><Input {...field} placeholder="INV-001" data-testid="input-invoice-number" /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="date" render={({ field }) => (
            <FormItem><FormLabel>Invoice Date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-invoice-date" /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="amount" render={({ field }) => (
          <FormItem><FormLabel>Amount</FormLabel><FormControl><Input type="number" step="0.01" {...field} data-testid="input-invoice-amount" /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem><FormLabel>Description</FormLabel><FormControl><Input {...field} data-testid="input-invoice-description" /></FormControl></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="status" render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl><SelectTrigger data-testid="select-invoice-status"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="paidDate" render={({ field }) => (
            <FormItem><FormLabel>Paid Date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-paid-date" /></FormControl></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Notes</FormLabel><FormControl><Textarea {...field} data-testid="input-invoice-notes" /></FormControl></FormItem>
        )} />
        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-invoice">
            {invoice ? "Update" : "Record"} Invoice
          </Button>
        </div>
      </form>
    </Form>
  );
}

const statusConfig: Record<string, { color: string; icon: typeof Clock }> = {
  pending: { color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300", icon: Clock },
  approved: { color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300", icon: CheckCircle },
  paid: { color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300", icon: CheckCircle },
};

export default function AssociateInvoicesPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [editInvoice, setEditInvoice] = useState<AssociateInvoice | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const { toast } = useToast();

  const { data: invoicesList = [], isLoading } = useQuery<AssociateInvoice[]>({
    queryKey: ["/api/associate-invoices"],
    staleTime: 0,
  });

  const { data: associates = [] } = useQuery<Associate[]>({ queryKey: ["/api/associates"] });
  const { data: projects = [] } = useQuery<Project[]>({ queryKey: ["/api/projects"] });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/associate-invoices/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associate-invoices"] });
      toast({ title: "Invoice deleted" });
    },
  });

  const associateMap = Object.fromEntries(associates.map(a => [a.id, a.name]));
  const projectMap = Object.fromEntries(projects.map(p => [p.id, p.name]));

  const filtered = invoicesList.filter(inv => {
    const name = associateMap[inv.associateId] || "";
    const matchesSearch = name.toLowerCase().includes(search.toLowerCase()) ||
      (inv.invoiceNumber || "").toLowerCase().includes(search.toLowerCase()) ||
      (inv.description || "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPending = invoicesList.filter(i => i.status === "pending").reduce((s, i) => s + parseFloat(i.amount || "0"), 0);
  const totalApproved = invoicesList.filter(i => i.status === "approved").reduce((s, i) => s + parseFloat(i.amount || "0"), 0);
  const totalPaid = invoicesList.filter(i => i.status === "paid").reduce((s, i) => s + parseFloat(i.amount || "0"), 0);

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-3 gap-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-associate-invoices-title">Associate Invoices</h1>
          <p className="text-sm text-muted-foreground mt-1">Track invoices from independent contractors</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-associate-invoice"><Plus className="w-4 h-4 mr-2" />Record Invoice</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Record Associate Invoice</DialogTitle></DialogHeader>
            <InvoiceForm associates={associates} projects={projects} onSuccess={() => setCreateOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-md bg-yellow-100 dark:bg-yellow-900/30">
              <Clock className="w-5 h-5 text-yellow-700 dark:text-yellow-300" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Pending</p>
              <p className="text-lg font-semibold" data-testid="text-pending-total">{formatCurrency(String(totalPending))}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-md bg-blue-100 dark:bg-blue-900/30">
              <CheckCircle className="w-5 h-5 text-blue-700 dark:text-blue-300" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Approved</p>
              <p className="text-lg font-semibold" data-testid="text-approved-total">{formatCurrency(String(totalApproved))}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-md bg-green-100 dark:bg-green-900/30">
              <DollarSign className="w-5 h-5 text-green-700 dark:text-green-300" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Paid</p>
              <p className="text-lg font-semibold" data-testid="text-paid-total">{formatCurrency(String(totalPaid))}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search invoices..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" data-testid="input-search-associate-invoices" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36" data-testid="select-invoice-status-filter"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <FileInput className="h-12 w-12 mb-4 opacity-30" />
          <p className="text-lg font-medium mb-1">No associate invoices found</p>
          <p className="text-sm">Record an invoice from an associate to get started</p>
        </div>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Associate</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Paid Date</TableHead>
                <TableHead className="w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((inv) => {
                const sc = statusConfig[inv.status || "pending"];
                return (
                  <TableRow key={inv.id} data-testid={`row-associate-invoice-${inv.id}`}>
                    <TableCell className="font-medium" data-testid={`text-inv-number-${inv.id}`}>
                      {inv.invoiceNumber || "-"}
                    </TableCell>
                    <TableCell data-testid={`text-inv-associate-${inv.id}`}>
                      {associateMap[inv.associateId] || `#${inv.associateId}`}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {inv.projectId ? projectMap[inv.projectId] || "-" : "-"}
                    </TableCell>
                    <TableCell>{formatDate(inv.date)}</TableCell>
                    <TableCell className="font-medium" data-testid={`text-inv-amount-${inv.id}`}>
                      {formatCurrency(inv.amount)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={`text-xs ${sc?.color || ""}`}>
                        {inv.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{inv.paidDate ? formatDate(inv.paidDate) : "-"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Dialog open={editInvoice?.id === inv.id} onOpenChange={(open) => !open && setEditInvoice(null)}>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setEditInvoice(inv)} data-testid={`button-edit-inv-${inv.id}`}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                            <DialogHeader><DialogTitle>Edit Associate Invoice</DialogTitle></DialogHeader>
                            {editInvoice && <InvoiceForm invoice={editInvoice} associates={associates} projects={projects} onSuccess={() => setEditInvoice(null)} />}
                          </DialogContent>
                        </Dialog>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => deleteMutation.mutate(inv.id)} data-testid={`button-delete-inv-${inv.id}`}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
