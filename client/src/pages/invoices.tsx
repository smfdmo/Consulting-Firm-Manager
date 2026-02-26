import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, FileText, Trash2, Send, CheckCircle } from "lucide-react";
import { formatCurrency, formatDate, getStatusColor } from "@/lib/formatters";
import type { Invoice, Client } from "@shared/schema";

const invoiceFormSchema = z.object({
  invoiceNumber: z.string().min(1, "Invoice number required"),
  clientId: z.string().optional().default(""),
  date: z.string().min(1, "Date is required"),
  dueDate: z.string().optional().default(""),
  notes: z.string().optional().default(""),
});

type LineItem = { description: string; quantity: string; rate: string; amount: string };

function InvoiceForm({ clients, invoiceType, onSuccess }: { clients: Client[]; invoiceType: "external" | "internal"; onSuccess: () => void }) {
  const { toast } = useToast();
  const [lineItems, setLineItems] = useState<LineItem[]>([{ description: "", quantity: "1", rate: "0", amount: "0" }]);

  const form = useForm<z.infer<typeof invoiceFormSchema>>({
    resolver: zodResolver(invoiceFormSchema),
    defaultValues: {
      invoiceNumber: "",
      clientId: "",
      date: new Date().toISOString().split("T")[0],
      dueDate: "",
      notes: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/invoices", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      onSuccess();
      toast({ title: "Invoice created" });
    },
  });

  function updateLineItem(index: number, field: string, value: string) {
    const updated = [...lineItems];
    (updated[index] as any)[field] = value;
    if (field === "quantity" || field === "rate") {
      const qty = parseFloat(updated[index].quantity) || 0;
      const rate = parseFloat(updated[index].rate) || 0;
      updated[index].amount = (qty * rate).toFixed(2);
    }
    setLineItems(updated);
  }

  function onSubmit(values: z.infer<typeof invoiceFormSchema>) {
    const subtotal = lineItems.reduce((s, li) => s + parseFloat(li.amount || "0"), 0);
    createMutation.mutate({
      ...values,
      type: invoiceType,
      clientId: invoiceType === "external" && values.clientId ? parseInt(values.clientId) : null,
      dueDate: values.dueDate || null,
      subtotal: subtotal.toFixed(2),
      tax: "0",
      total: subtotal.toFixed(2),
      lineItems: lineItems.filter(li => li.description),
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="invoiceNumber" render={({ field }) => (
            <FormItem>
              <FormLabel>Invoice Number</FormLabel>
              <FormControl><Input {...field} placeholder={invoiceType === "external" ? "SPS-2026-XXX" : "MJPSA-2026-XXX"} data-testid="input-invoice-number" /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          {invoiceType === "external" && (
            <FormField control={form.control} name="clientId" render={({ field }) => (
              <FormItem>
                <FormLabel>Client</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl><SelectTrigger data-testid="select-invoice-client"><SelectValue placeholder="Select client" /></SelectTrigger></FormControl>
                  <SelectContent>{clients.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </FormItem>
            )} />
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="date" render={({ field }) => (
            <FormItem><FormLabel>Invoice Date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-invoice-date" /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="dueDate" render={({ field }) => (
            <FormItem><FormLabel>Due Date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-invoice-due-date" /></FormControl></FormItem>
          )} />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <FormLabel>Line Items</FormLabel>
            <Button type="button" variant="outline" size="sm" onClick={() => setLineItems([...lineItems, { description: "", quantity: "1", rate: "0", amount: "0" }])} data-testid="button-add-line-item">
              <Plus className="w-3 h-3 mr-1" />Add Line
            </Button>
          </div>
          {lineItems.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-end">
              <div className="col-span-5">
                <Input placeholder="Description" value={item.description} onChange={(e) => updateLineItem(idx, "description", e.target.value)} data-testid={`input-line-description-${idx}`} />
              </div>
              <div className="col-span-2">
                <Input type="number" step="0.01" placeholder="Qty" value={item.quantity} onChange={(e) => updateLineItem(idx, "quantity", e.target.value)} data-testid={`input-line-qty-${idx}`} />
              </div>
              <div className="col-span-2">
                <Input type="number" step="0.01" placeholder="Rate" value={item.rate} onChange={(e) => updateLineItem(idx, "rate", e.target.value)} data-testid={`input-line-rate-${idx}`} />
              </div>
              <div className="col-span-2">
                <Input value={formatCurrency(item.amount)} disabled className="text-right" />
              </div>
              <div className="col-span-1">
                {lineItems.length > 1 && (
                  <Button type="button" variant="ghost" size="icon" onClick={() => setLineItems(lineItems.filter((_, i) => i !== idx))}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
          <div className="text-right text-sm font-medium pt-2 border-t">
            Total: {formatCurrency(lineItems.reduce((s, li) => s + parseFloat(li.amount || "0"), 0))}
          </div>
        </div>

        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Notes</FormLabel><FormControl><Textarea {...field} data-testid="input-invoice-notes" /></FormControl></FormItem>
        )} />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-invoice">Create Invoice</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Invoices() {
  const [open, setOpen] = useState(false);
  const [invoiceType, setInvoiceType] = useState<"external" | "internal">("external");
  const { toast } = useToast();

  const { data: invoices = [], isLoading } = useQuery<Invoice[]>({ queryKey: ["/api/invoices"] });
  const { data: clients = [] } = useQuery<Client[]>({ queryKey: ["/api/clients"] });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest("PATCH", `/api/invoices/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Invoice updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/invoices/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Invoice deleted" });
    },
  });

  const clientMap = Object.fromEntries(clients.map(c => [c.id, c.name]));
  const externalInvoices = invoices.filter(i => i.type === "external");
  const internalInvoices = invoices.filter(i => i.type === "internal");

  function InvoiceTable({ items }: { items: Invoice[] }) {
    if (items.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <FileText className="h-10 w-10 mb-3 opacity-30" /><p className="text-sm">No invoices yet</p>
        </div>
      );
    }
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice #</TableHead>
            <TableHead>{items[0]?.type === "external" ? "Client" : "Type"}</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Due Date</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((invoice) => (
            <TableRow key={invoice.id} data-testid={`row-invoice-${invoice.id}`}>
              <TableCell className="font-medium text-sm">{invoice.invoiceNumber}</TableCell>
              <TableCell className="text-sm">{invoice.type === "external" ? clientMap[invoice.clientId!] || "Unknown" : "MJPSA to SPS"}</TableCell>
              <TableCell className="text-sm">{formatDate(invoice.date)}</TableCell>
              <TableCell className="text-sm">{formatDate(invoice.dueDate)}</TableCell>
              <TableCell className="text-sm text-right font-medium">{formatCurrency(invoice.total)}</TableCell>
              <TableCell><Badge variant="secondary" className={getStatusColor(invoice.status || "draft")}>{invoice.status}</Badge></TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  {invoice.status === "draft" && (
                    <Button variant="ghost" size="icon" onClick={() => updateMutation.mutate({ id: invoice.id, data: { status: "sent" } })} data-testid={`button-send-invoice-${invoice.id}`}>
                      <Send className="w-4 h-4" />
                    </Button>
                  )}
                  {invoice.status === "sent" && (
                    <Button variant="ghost" size="icon" onClick={() => updateMutation.mutate({ id: invoice.id, data: { status: "paid" } })} data-testid={`button-paid-invoice-${invoice.id}`}>
                      <CheckCircle className="w-4 h-4" />
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(invoice.id)} data-testid={`button-delete-invoice-${invoice.id}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  if (isLoading) {
    return <div className="p-6 space-y-6"><Skeleton className="h-8 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-invoices-title">Invoices</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage SPS external and MJPSA internal invoices</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setInvoiceType("external"); }}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-invoice"><Plus className="w-4 h-4 mr-2" />Create Invoice</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>New Invoice</DialogTitle></DialogHeader>
            <div className="flex gap-2 mb-4">
              <Button type="button" variant={invoiceType === "external" ? "default" : "outline"} onClick={() => setInvoiceType("external")} data-testid="button-external-type">
                SPS External
              </Button>
              <Button type="button" variant={invoiceType === "internal" ? "default" : "outline"} onClick={() => setInvoiceType("internal")} data-testid="button-internal-type">
                MJPSA Internal
              </Button>
            </div>
            <InvoiceForm key={invoiceType} clients={clients} invoiceType={invoiceType} onSuccess={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="external">
        <TabsList data-testid="tabs-invoice-type">
          <TabsTrigger value="external" data-testid="tab-external">SPS External ({externalInvoices.length})</TabsTrigger>
          <TabsTrigger value="internal" data-testid="tab-internal">MJPSA Internal ({internalInvoices.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="external">
          <Card><CardContent className="p-0"><InvoiceTable items={externalInvoices} /></CardContent></Card>
        </TabsContent>
        <TabsContent value="internal">
          <Card><CardContent className="p-0"><InvoiceTable items={internalInvoices} /></CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
