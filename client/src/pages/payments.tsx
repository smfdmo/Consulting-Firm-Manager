import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, CreditCard, Trash2 } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/formatters";
import type { Payment, Invoice } from "@shared/schema";

const paymentFormSchema = z.object({
  invoiceId: z.string().min(1, "Invoice is required"),
  date: z.string().min(1, "Date is required"),
  amount: z.string().min(1, "Amount is required"),
  method: z.string().default("check"),
  notes: z.string().optional().default(""),
});

function PaymentForm({ invoices, onSuccess }: { invoices: Invoice[]; onSuccess: () => void }) {
  const { toast } = useToast();
  const unpaidInvoices = invoices.filter(i => i.status !== "paid" && i.status !== "draft");

  const form = useForm<z.infer<typeof paymentFormSchema>>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: { invoiceId: "", date: new Date().toISOString().split("T")[0], amount: "", method: "check", notes: "" },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/payments", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      onSuccess();
      toast({ title: "Payment recorded" });
    },
  });

  function onSubmit(values: z.infer<typeof paymentFormSchema>) {
    createMutation.mutate({ ...values, invoiceId: parseInt(values.invoiceId) });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="invoiceId" render={({ field }) => (
          <FormItem>
            <FormLabel>Invoice</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <FormControl><SelectTrigger data-testid="select-payment-invoice"><SelectValue placeholder="Select invoice" /></SelectTrigger></FormControl>
              <SelectContent>
                {unpaidInvoices.map(inv => (
                  <SelectItem key={inv.id} value={String(inv.id)}>{inv.invoiceNumber} - {formatCurrency(inv.total)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="date" render={({ field }) => (
            <FormItem><FormLabel>Payment Date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-payment-date" /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="amount" render={({ field }) => (
            <FormItem><FormLabel>Amount</FormLabel><FormControl><Input type="number" step="0.01" {...field} data-testid="input-payment-amount" /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="method" render={({ field }) => (
          <FormItem>
            <FormLabel>Payment Method</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem value="check">Check</SelectItem>
                <SelectItem value="ach">ACH Transfer</SelectItem>
                <SelectItem value="wire">Wire Transfer</SelectItem>
                <SelectItem value="credit_card">Credit Card</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </FormItem>
        )} />
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Notes</FormLabel><FormControl><Textarea {...field} data-testid="input-payment-notes" /></FormControl></FormItem>
        )} />
        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-payment">Record Payment</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Payments() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const { data: payments = [], isLoading } = useQuery<Payment[]>({ queryKey: ["/api/payments"] });
  const { data: invoices = [] } = useQuery<Invoice[]>({ queryKey: ["/api/invoices"] });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/payments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payments"] });
      toast({ title: "Payment deleted" });
    },
  });

  const invoiceMap = Object.fromEntries(invoices.map(i => [i.id, i]));
  const totalReceived = payments.reduce((s, p) => s + parseFloat(p.amount || "0"), 0);

  if (isLoading) {
    return <div className="p-6 space-y-6"><Skeleton className="h-8 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-payments-title">Payments</h1>
          <p className="text-sm text-muted-foreground mt-1">Record and track payments received</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-payment"><Plus className="w-4 h-4 mr-2" />Record Payment</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Record Payment</DialogTitle></DialogHeader>
            <PaymentForm invoices={invoices} onSuccess={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <Card><CardContent className="p-4">
        <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Payments Received</p>
        <p className="text-2xl font-bold mt-1" data-testid="text-total-payments">{formatCurrency(totalReceived)}</p>
      </CardContent></Card>

      {payments.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <CreditCard className="h-12 w-12 mb-4 opacity-30" /><p className="text-lg font-medium mb-1">No payments recorded</p>
          <p className="text-sm">Record a payment against an invoice</p>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => {
                  const inv = invoiceMap[payment.invoiceId];
                  return (
                    <TableRow key={payment.id} data-testid={`row-payment-${payment.id}`}>
                      <TableCell className="text-sm">{formatDate(payment.date)}</TableCell>
                      <TableCell className="text-sm font-medium">{inv?.invoiceNumber || "Unknown"}</TableCell>
                      <TableCell className="text-sm text-right font-medium">{formatCurrency(payment.amount)}</TableCell>
                      <TableCell className="text-sm capitalize">{payment.method?.replace("_", " ")}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{payment.notes}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(payment.id)} data-testid={`button-delete-payment-${payment.id}`}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
