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
import { Plus, Clock, Trash2 } from "lucide-react";
import { formatCurrency, formatDate, formatHours, getEntityBadge } from "@/lib/formatters";
import type { TimeEntry, Project } from "@shared/schema";

const timeFormSchema = z.object({
  projectId: z.string().min(1, "Project is required"),
  date: z.string().min(1, "Date is required"),
  duration: z.string().min(1, "Hours required"),
  description: z.string().min(1, "Description is required"),
  rate: z.string().default("275"),
  performedByEntity: z.string().default("SPS"),
  billable: z.boolean().default(true),
});

function TimeForm({ projects, onSuccess }: { projects: Project[]; onSuccess: () => void }) {
  const { toast } = useToast();
  const form = useForm<z.infer<typeof timeFormSchema>>({
    resolver: zodResolver(timeFormSchema),
    defaultValues: {
      projectId: "", date: new Date().toISOString().split("T")[0], duration: "",
      description: "", rate: "275", performedByEntity: "SPS", billable: true,
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/time-entries", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      onSuccess();
      toast({ title: "Time entry created" });
    },
  });

  function onSubmit(values: z.infer<typeof timeFormSchema>) {
    createMutation.mutate({ ...values, projectId: parseInt(values.projectId) });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="projectId" render={({ field }) => (
          <FormItem>
            <FormLabel>Project</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <FormControl><SelectTrigger data-testid="select-time-project"><SelectValue placeholder="Select project" /></SelectTrigger></FormControl>
              <SelectContent>{projects.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="date" render={({ field }) => (
            <FormItem><FormLabel>Date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-time-date" /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="duration" render={({ field }) => (
            <FormItem><FormLabel>Hours</FormLabel><FormControl><Input type="number" step="0.25" min="0.25" {...field} data-testid="input-time-hours" /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem><FormLabel>Description</FormLabel><FormControl><Input {...field} data-testid="input-time-description" /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="rate" render={({ field }) => (
            <FormItem><FormLabel>Rate ($/hr)</FormLabel><FormControl><Input type="number" step="0.01" {...field} data-testid="input-time-rate" /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="performedByEntity" render={({ field }) => (
            <FormItem>
              <FormLabel>Entity</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl><SelectTrigger data-testid="select-time-entity"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="SPS">SPS</SelectItem>
                  <SelectItem value="MJPSA">MJPSA</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="billable" render={({ field }) => (
          <FormItem className="flex items-center gap-2">
            <FormControl>
              <Checkbox checked={field.value} onCheckedChange={field.onChange} data-testid="checkbox-billable" />
            </FormControl>
            <FormLabel className="!mt-0">Billable</FormLabel>
          </FormItem>
        )} />
        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-time">Save Entry</Button>
        </div>
      </form>
    </Form>
  );
}

export default function TimeTracking() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const { data: entries = [], isLoading } = useQuery<TimeEntry[]>({ queryKey: ["/api/time-entries"] });
  const { data: projects = [] } = useQuery<Project[]>({ queryKey: ["/api/projects"] });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/time-entries/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Time entry deleted" });
    },
  });

  const projectMap = Object.fromEntries(projects.map(p => [p.id, p.name]));
  const totalHours = entries.reduce((s, e) => s + parseFloat(e.duration || "0"), 0);
  const billableHours = entries.filter(e => e.billable).reduce((s, e) => s + parseFloat(e.duration || "0"), 0);
  const totalAmount = entries.filter(e => e.billable).reduce((s, e) => s + parseFloat(e.duration || "0") * parseFloat(e.rate || "0"), 0);

  if (isLoading) {
    return (
      <div className="p-6 space-y-6"><Skeleton className="h-8 w-48" /><Skeleton className="h-64" /></div>
    );
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-time-title">Time Tracking</h1>
          <p className="text-sm text-muted-foreground mt-1">Log hours by project, entity, and rate</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-time"><Plus className="w-4 h-4 mr-2" />Log Time</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Log Time Entry</DialogTitle></DialogHeader>
            <TimeForm projects={projects} onSuccess={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Hours</p>
          <p className="text-2xl font-bold mt-1" data-testid="text-total-hours">{formatHours(totalHours)}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Billable Hours</p>
          <p className="text-2xl font-bold mt-1" data-testid="text-billable-hours">{formatHours(billableHours)}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Billable Amount</p>
          <p className="text-2xl font-bold mt-1" data-testid="text-billable-amount">{formatCurrency(totalAmount)}</p>
        </CardContent></Card>
      </div>

      {entries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Clock className="h-12 w-12 mb-4 opacity-30" /><p className="text-lg font-medium mb-1">No time entries</p>
          <p className="text-sm">Log your first time entry to get started</p>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Hours</TableHead>
                  <TableHead className="text-right">Rate</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Billable</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id} data-testid={`row-time-${entry.id}`}>
                    <TableCell className="text-sm">{formatDate(entry.date)}</TableCell>
                    <TableCell className="text-sm">{projectMap[entry.projectId] || "Unknown"}</TableCell>
                    <TableCell className="text-sm max-w-xs truncate">{entry.description}</TableCell>
                    <TableCell className="text-sm text-right font-medium">{formatHours(entry.duration)}</TableCell>
                    <TableCell className="text-sm text-right">{formatCurrency(entry.rate)}</TableCell>
                    <TableCell className="text-sm text-right font-medium">
                      {formatCurrency(parseFloat(entry.duration || "0") * parseFloat(entry.rate || "0"))}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={getEntityBadge(entry.performedByEntity || "SPS")}>{entry.performedByEntity}</Badge>
                    </TableCell>
                    <TableCell>
                      {entry.billable ? (
                        <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">Yes</Badge>
                      ) : <Badge variant="secondary">No</Badge>}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(entry.id)} data-testid={`button-delete-time-${entry.id}`}>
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
