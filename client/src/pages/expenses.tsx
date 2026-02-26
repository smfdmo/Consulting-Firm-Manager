import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Receipt, Trash2 } from "lucide-react";
import { formatCurrency, formatDate, getEntityBadge } from "@/lib/formatters";
import type { Expense, Project } from "@shared/schema";

const expenseFormSchema = z.object({
  projectId: z.string().min(1, "Project is required"),
  date: z.string().min(1, "Date is required"),
  amount: z.string().min(1, "Amount is required"),
  vendor: z.string().optional().default(""),
  category: z.string().default("Travel"),
  description: z.string().optional().default(""),
  paidByEntity: z.string().default("SPS"),
  reimbursable: z.boolean().default(false),
});

function ExpenseForm({ projects, onSuccess }: { projects: Project[]; onSuccess: () => void }) {
  const { toast } = useToast();
  const form = useForm<z.infer<typeof expenseFormSchema>>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      projectId: "", date: new Date().toISOString().split("T")[0], amount: "",
      vendor: "", category: "Travel", description: "", paidByEntity: "SPS", reimbursable: false,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/expenses", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      onSuccess();
      toast({ title: "Expense recorded" });
    },
  });

  function onSubmit(values: z.infer<typeof expenseFormSchema>) {
    createMutation.mutate({ ...values, projectId: parseInt(values.projectId) });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="projectId" render={({ field }) => (
          <FormItem>
            <FormLabel>Project</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <FormControl><SelectTrigger data-testid="select-expense-project"><SelectValue placeholder="Select project" /></SelectTrigger></FormControl>
              <SelectContent>{projects.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="date" render={({ field }) => (
            <FormItem><FormLabel>Date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-expense-date" /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="amount" render={({ field }) => (
            <FormItem><FormLabel>Amount</FormLabel><FormControl><Input type="number" step="0.01" {...field} data-testid="input-expense-amount" /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="vendor" render={({ field }) => (
            <FormItem><FormLabel>Vendor</FormLabel><FormControl><Input {...field} data-testid="input-expense-vendor" /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="category" render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="Travel">Travel</SelectItem>
                  <SelectItem value="Supplies">Supplies</SelectItem>
                  <SelectItem value="Subscriptions">Subscriptions</SelectItem>
                  <SelectItem value="Meals">Meals</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem><FormLabel>Description</FormLabel><FormControl><Input {...field} data-testid="input-expense-description" /></FormControl></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="paidByEntity" render={({ field }) => (
            <FormItem>
              <FormLabel>Paid By</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="SPS">SPS</SelectItem>
                  <SelectItem value="MJPSA">MJPSA</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="reimbursable" render={({ field }) => (
            <FormItem className="flex items-end gap-2 pb-2">
              <FormControl>
                <Checkbox checked={field.value} onCheckedChange={field.onChange} data-testid="checkbox-reimbursable" />
              </FormControl>
              <FormLabel className="!mt-0">Reimbursable</FormLabel>
            </FormItem>
          )} />
        </div>
        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-expense">Save Expense</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Expenses() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const { data: expenses = [], isLoading } = useQuery<Expense[]>({ queryKey: ["/api/expenses"] });
  const { data: projects = [] } = useQuery<Project[]>({ queryKey: ["/api/projects"] });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/expenses/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      toast({ title: "Expense deleted" });
    },
  });

  const projectMap = Object.fromEntries(projects.map(p => [p.id, p.name]));
  const totalExpenses = expenses.reduce((s, e) => s + parseFloat(e.amount || "0"), 0);
  const reimbursable = expenses.filter(e => e.reimbursable).reduce((s, e) => s + parseFloat(e.amount || "0"), 0);

  if (isLoading) {
    return <div className="p-6 space-y-6"><Skeleton className="h-8 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-expenses-title">Expenses</h1>
          <p className="text-sm text-muted-foreground mt-1">Track project expenses by entity</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-expense"><Plus className="w-4 h-4 mr-2" />Add Expense</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Record Expense</DialogTitle></DialogHeader>
            <ExpenseForm projects={projects} onSuccess={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Expenses</p>
          <p className="text-2xl font-bold mt-1" data-testid="text-total-expenses">{formatCurrency(totalExpenses)}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Reimbursable</p>
          <p className="text-2xl font-bold mt-1" data-testid="text-reimbursable">{formatCurrency(reimbursable)}</p>
        </CardContent></Card>
      </div>

      {expenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Receipt className="h-12 w-12 mb-4 opacity-30" /><p className="text-lg font-medium mb-1">No expenses recorded</p>
          <p className="text-sm">Add an expense to track project costs</p>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Reimb.</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expenses.map((expense) => (
                  <TableRow key={expense.id} data-testid={`row-expense-${expense.id}`}>
                    <TableCell className="text-sm">{formatDate(expense.date)}</TableCell>
                    <TableCell className="text-sm">{projectMap[expense.projectId] || "Unknown"}</TableCell>
                    <TableCell className="text-sm">{expense.vendor}</TableCell>
                    <TableCell><Badge variant="secondary">{expense.category}</Badge></TableCell>
                    <TableCell className="text-sm max-w-xs truncate">{expense.description}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{formatCurrency(expense.amount)}</TableCell>
                    <TableCell><Badge variant="secondary" className={getEntityBadge(expense.paidByEntity || "SPS")}>{expense.paidByEntity}</Badge></TableCell>
                    <TableCell>
                      {expense.reimbursable ? (
                        <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">Yes</Badge>
                      ) : <Badge variant="secondary">No</Badge>}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(expense.id)} data-testid={`button-delete-expense-${expense.id}`}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
