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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ImageUpload } from "@/components/image-upload";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Search, Mail, Phone, MapPin, UserCheck, Pencil, Trash2, User, Crown, Building2, FolderKanban, Receipt, DollarSign, ChevronDown, Send, Clock } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { formatCurrency, formatDate, getStatusColor, formatPhoneNumber } from "@/lib/formatters";
import type { Associate, Project, ProjectAssignment, AssociateInvoice, TimeEntry } from "@shared/schema";

const roleColors: Record<string, string> = {
  "Owner": "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  "Senior Associate": "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  "Associate": "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  "Bookkeeper": "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
};

const associateFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  company: z.string().optional().default(""),
  role: z.string().min(1, "Role is required"),
  email: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  address: z.string().optional().default(""),
  bio: z.string().optional().default(""),
  imageUrl: z.string().optional().default(""),
  entity: z.string().default("SPS"),
  status: z.string().default("active"),
});

type AssociateFormValues = z.infer<typeof associateFormSchema>;

function AssociateForm({ associate, onSuccess }: { associate?: Associate | null; onSuccess: () => void }) {
  const { toast } = useToast();

  const form = useForm<AssociateFormValues>({
    resolver: zodResolver(associateFormSchema),
    defaultValues: {
      name: associate?.name || "",
      company: associate?.company || "",
      role: associate?.role || "Associate",
      email: associate?.email || "",
      phone: associate?.phone || "",
      address: associate?.address || "",
      bio: associate?.bio || "",
      imageUrl: associate?.imageUrl || "",
      entity: associate?.entity || "SPS",
      status: associate?.status || "active",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: AssociateFormValues) => apiRequest("POST", "/api/associates", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associates"] });
      onSuccess();
      toast({ title: "Associate added" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: AssociateFormValues) => apiRequest("PATCH", `/api/associates/${associate!.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associates"] });
      onSuccess();
      toast({ title: "Associate updated" });
    },
  });

  function onSubmit(values: AssociateFormValues) {
    const data = {
      ...values,
      company: values.company || null,
    };
    if (associate) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem>
              <FormLabel>Full Name</FormLabel>
              <FormControl><Input {...field} data-testid="input-associate-name" /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="company" render={({ field }) => (
            <FormItem>
              <FormLabel>Company</FormLabel>
              <FormControl><Input {...field} placeholder="e.g., ABC Consulting LLC" data-testid="input-associate-company" /></FormControl>
            </FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="role" render={({ field }) => (
            <FormItem>
              <FormLabel>Role</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger data-testid="select-associate-role"><SelectValue /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="Owner">Owner</SelectItem>
                  <SelectItem value="Senior Associate">Senior Associate</SelectItem>
                  <SelectItem value="Associate">Associate</SelectItem>
                  <SelectItem value="Bookkeeper">Bookkeeper</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="entity" render={({ field }) => (
            <FormItem>
              <FormLabel>Entity</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger data-testid="select-associate-entity"><SelectValue /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="SPS">SPS</SelectItem>
                  <SelectItem value="MJPSA">MJPSA</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl><Input type="email" {...field} data-testid="input-associate-email" /></FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="phone" render={({ field }) => (
            <FormItem>
              <FormLabel>Phone</FormLabel>
              <FormControl><Input {...field} onChange={e => field.onChange(formatPhoneNumber(e.target.value))} placeholder="555-123-4567" data-testid="input-associate-phone" /></FormControl>
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="address" render={({ field }) => (
          <FormItem>
            <FormLabel>Address</FormLabel>
            <FormControl><Input {...field} data-testid="input-associate-address" /></FormControl>
          </FormItem>
        )} />
        <FormField control={form.control} name="imageUrl" render={({ field }) => (
          <FormItem>
            <FormLabel>Photo</FormLabel>
            <FormControl>
              <ImageUpload value={field.value || ""} onChange={field.onChange} placeholder="Upload photo or paste URL" testIdPrefix="associate-photo" previewSize="md" />
            </FormControl>
          </FormItem>
        )} />
        <FormField control={form.control} name="bio" render={({ field }) => (
          <FormItem>
            <FormLabel>Bio</FormLabel>
            <FormControl><Textarea {...field} data-testid="input-associate-bio" /></FormControl>
          </FormItem>
        )} />
        <FormField control={form.control} name="status" render={({ field }) => (
          <FormItem>
            <FormLabel>Status</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <FormControl>
                <SelectTrigger data-testid="select-associate-status"><SelectValue /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </FormItem>
        )} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-associate">
            {associate ? "Update" : "Add"} Associate
          </Button>
        </div>
      </form>
    </Form>
  );
}

function AssociateProjects({ associateId }: { associateId: number }) {
  const { data: assignments = [] } = useQuery<ProjectAssignment[]>({
    queryKey: ["/api/associates", associateId, "assignments"],
  });

  const { data: allProjects = [] } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const projectMap = Object.fromEntries(allProjects.map(p => [p.id, p]));

  return (
    <div className="space-y-2 pt-2">
      {assignments.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">No project assignments yet. Assign this associate to projects from the project detail page.</p>
      ) : (
        <div className="space-y-1.5">
          {assignments.map(a => {
            const project = projectMap[a.projectId];
            return (
              <div key={a.id} className="flex items-center gap-2 py-1.5 px-2 bg-muted/50 rounded-lg" data-testid={`assignment-row-${a.id}`}>
                <FolderKanban className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="text-sm font-medium truncate flex-1">{project?.name || `Project #${a.projectId}`}</span>
                {project && (
                  <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 h-4 shrink-0 ${getStatusColor(project.status || "pipeline")}`}>
                    {project.status}
                  </Badge>
                )}
                {a.role && <Badge variant="outline" className="text-[10px]">{a.role}</Badge>}
                {a.hourlyRate && (
                  <span className="text-xs text-muted-foreground">${a.hourlyRate}/hr</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AssociateInvoices({ associateId }: { associateId: number }) {
  const { toast } = useToast();

  const { data: invoices = [] } = useQuery<AssociateInvoice[]>({
    queryKey: ["/api/associates", associateId, "invoices"],
  });

  const { data: allProjects = [] } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const projectMap = Object.fromEntries(allProjects.map(p => [p.id, p]));

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, paidDate }: { id: number; status: string; paidDate?: string }) =>
      apiRequest("PATCH", `/api/associate-invoices/${id}`, { status, paidDate }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associates", associateId, "invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/associate-invoices"] });
      toast({ title: "Invoice updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/associate-invoices/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associates", associateId, "invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/associate-invoices"] });
      toast({ title: "Invoice deleted" });
    },
  });

  const totalPaid = invoices.filter(i => i.status === "paid").reduce((sum, i) => sum + (parseFloat(i.amount || "0") || 0), 0);
  const totalPending = invoices.filter(i => i.status === "pending").reduce((sum, i) => sum + (parseFloat(i.amount || "0") || 0), 0);

  return (
    <div className="space-y-2 pt-2">
      {(totalPaid > 0 || totalPending > 0) && (
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-muted/50 rounded-lg p-2">
            <span className="text-muted-foreground">Pending</span>
            <p className="font-semibold" data-testid={`text-pending-${associateId}`}>{formatCurrency(totalPending)}</p>
          </div>
          <div className="bg-muted/50 rounded-lg p-2">
            <span className="text-muted-foreground">Paid</span>
            <p className="font-semibold" data-testid={`text-paid-${associateId}`}>{formatCurrency(totalPaid)}</p>
          </div>
        </div>
      )}

      {invoices.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">No invoices yet. Add invoices from the Associate Invoices page.</p>
      ) : (
        <div className="space-y-1">
          {invoices.map(inv => (
            <div key={inv.id} className="flex items-center gap-2 py-1 text-xs" data-testid={`assoc-invoice-row-${inv.id}`}>
              <span className="truncate flex-1">
                {inv.invoiceNumber || inv.description || `Invoice #${inv.id}`}
                {inv.projectId && projectMap[inv.projectId] && (
                  <span className="text-muted-foreground ml-1">({projectMap[inv.projectId].name})</span>
                )}
              </span>
              <span className="text-muted-foreground">{formatDate(inv.date)}</span>
              <span className="font-medium">{formatCurrency(inv.amount)}</span>
              <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 ${getStatusColor(inv.status || "pending")}`}>
                {inv.status}
              </Badge>
              {inv.status === "pending" && (
                <Button variant="ghost" size="sm" className="text-xs p-1" onClick={() => updateStatusMutation.mutate({ id: inv.id, status: "approved" })} data-testid={`button-approve-${inv.id}`}>
                  <Send className="w-3 h-3" />
                </Button>
              )}
              {inv.status === "approved" && (
                <Button variant="ghost" size="sm" className="text-xs p-1" onClick={() => updateStatusMutation.mutate({ id: inv.id, status: "paid", paidDate: new Date().toISOString().split("T")[0] })} data-testid={`button-mark-paid-${inv.id}`}>
                  <DollarSign className="w-3 h-3" />
                </Button>
              )}
              {inv.status === "pending" && (
                <Button variant="ghost" size="sm" className="text-xs p-1" onClick={() => deleteMutation.mutate(inv.id)} data-testid={`button-delete-assoc-invoice-${inv.id}`}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AssociateTimeTracking({ associate }: { associate: Associate }) {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [duration, setDuration] = useState("");
  const [description, setDescription] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [billable, setBillable] = useState(true);
  const { toast } = useToast();

  const { data: entries = [] } = useQuery<TimeEntry[]>({
    queryKey: ["/api/associates", associate.id, "time-entries"],
  });

  const { data: assignments = [] } = useQuery<ProjectAssignment[]>({
    queryKey: ["/api/associates", associate.id, "assignments"],
  });

  const { data: allProjects = [] } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const projectMap = Object.fromEntries(allProjects.map(p => [p.id, p]));
  const assignedProjects = assignments.map(a => projectMap[a.projectId]).filter(Boolean) as Project[];

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/time-entries", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associates", associate.id, "time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      setDuration("");
      setDescription("");
      toast({ title: "Time entry added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/time-entries/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associates", associate.id, "time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      toast({ title: "Time entry removed" });
    },
  });

  function handleSubmit() {
    if (!selectedProject || !duration) return;
    const assignment = assignments.find(a => a.projectId === Number(selectedProject));
    createMutation.mutate({
      projectId: Number(selectedProject),
      associateId: associate.id,
      date,
      duration,
      description: description || null,
      billable,
      rate: assignment?.hourlyRate || null,
      performedByEntity: associate.entity || "SPS",
    });
  }

  const totalHours = entries.reduce((sum, e) => sum + (parseFloat(e.duration || "0") || 0), 0);
  const thisWeekEntries = entries.filter(e => {
    const entryDate = new Date(e.date);
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    return entryDate >= weekStart;
  });
  const weekHours = thisWeekEntries.reduce((sum, e) => sum + (parseFloat(e.duration || "0") || 0), 0);

  return (
    <div className="space-y-3 pt-2">
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-muted/50 rounded-lg p-2">
          <span className="text-muted-foreground">This Week</span>
          <p className="font-semibold" data-testid={`text-week-hours-${associate.id}`}>{weekHours.toFixed(1)} hrs</p>
        </div>
        <div className="bg-muted/50 rounded-lg p-2">
          <span className="text-muted-foreground">All Time</span>
          <p className="font-semibold" data-testid={`text-total-hours-${associate.id}`}>{totalHours.toFixed(1)} hrs</p>
        </div>
      </div>

      <div className="border rounded-lg p-3 space-y-2">
        <span className="text-xs font-medium">Log Time</span>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-muted-foreground">Date</label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="text-xs" data-testid={`input-time-date-${associate.id}`} />
          </div>
          <div>
            <label className="text-[10px] text-muted-foreground">Hours</label>
            <Input type="number" step="0.25" min="0" placeholder="0.0" value={duration} onChange={(e) => setDuration(e.target.value)} className="text-xs" data-testid={`input-time-hours-${associate.id}`} />
          </div>
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground">Project</label>
          {assignedProjects.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">No assigned projects. Assign this associate to projects first.</p>
          ) : (
            <Select value={selectedProject} onValueChange={setSelectedProject}>
              <SelectTrigger className="text-xs" data-testid={`select-time-project-${associate.id}`}><SelectValue placeholder="Select project..." /></SelectTrigger>
              <SelectContent>
                {assignedProjects.map(p => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <div>
          <label className="text-[10px] text-muted-foreground">Description</label>
          <Input placeholder="What did you work on?" value={description} onChange={(e) => setDescription(e.target.value)} className="text-xs" data-testid={`input-time-desc-${associate.id}`} />
        </div>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs">
            <Checkbox checked={billable} onCheckedChange={(v) => setBillable(!!v)} data-testid={`checkbox-billable-${associate.id}`} />
            Billable
          </label>
          <Button size="sm" className="text-xs" disabled={!selectedProject || !duration || createMutation.isPending} onClick={handleSubmit} data-testid={`button-log-time-${associate.id}`}>
            <Plus className="w-3 h-3 mr-1" />Log
          </Button>
        </div>
      </div>

      {entries.length > 0 && (
        <div className="space-y-1">
          <span className="text-xs font-medium text-muted-foreground">Recent Entries</span>
          {entries.slice(0, 10).map(entry => (
            <div key={entry.id} className="flex items-center gap-2 py-1 text-xs group" data-testid={`time-entry-${entry.id}`}>
              <Clock className="w-3 h-3 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground shrink-0">{formatDate(entry.date)}</span>
              <span className="font-medium shrink-0">{parseFloat(entry.duration || "0").toFixed(1)}h</span>
              <span className="truncate flex-1 text-muted-foreground">{projectMap[entry.projectId]?.name || `Project #${entry.projectId}`}</span>
              {entry.description && <span className="truncate text-muted-foreground max-w-[100px]">{entry.description}</span>}
              {!entry.billable && <Badge variant="outline" className="text-[10px] px-1 py-0">Non-bill</Badge>}
              <Button
                variant="ghost"
                size="sm"
                className="p-0 opacity-0 group-hover:opacity-100 shrink-0"
                onClick={() => deleteMutation.mutate(entry.id)}
                data-testid={`button-delete-time-${entry.id}`}
              >
                <Trash2 className="w-2.5 h-2.5" />
              </Button>
            </div>
          ))}
          {entries.length > 10 && (
            <p className="text-[10px] text-muted-foreground italic">Showing 10 of {entries.length} entries</p>
          )}
        </div>
      )}
    </div>
  );
}

function AssociateCard({ associate }: { associate: Associate }) {
  const [activeTab, setActiveTab] = useState<"projects" | "invoices" | "time" | "edit" | null>(null);
  const { toast } = useToast();

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/associates/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/associates"] });
      toast({ title: "Associate removed" });
    },
  });

  const initials = associate.name.split(" ").map(n => n[0]).join("").toUpperCase();
  const isExpanded = activeTab !== null;

  return (
    <Card className={`transition-all ${isExpanded ? "border-primary/30" : "hover-elevate"}`} data-testid={`card-associate-${associate.id}`}>
      <CardContent className="p-5">
        <div className="flex gap-4">
          <div className="shrink-0">
            {associate.imageUrl ? (
              <img
                src={associate.imageUrl}
                alt={associate.name}
                className="w-16 h-16 rounded-full object-cover border-2 border-muted"
                data-testid={`img-associate-${associate.id}`}
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center border-2 border-muted">
                <span className="text-lg font-semibold text-muted-foreground">{initials}</span>
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-base truncate" data-testid={`text-associate-name-${associate.id}`}>
                    {associate.name}
                  </h3>
                  {associate.role === "Owner" && <Crown className="w-4 h-4 text-amber-500 shrink-0" />}
                </div>
                {associate.company && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5" data-testid={`text-associate-company-${associate.id}`}>
                    <Building2 className="w-3 h-3" />{associate.company}
                  </p>
                )}
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className={`text-xs ${roleColors[associate.role] || ""}`} data-testid={`badge-role-${associate.id}`}>
                    {associate.role}
                  </Badge>
                  <Badge variant="outline" className="text-xs" data-testid={`badge-entity-${associate.id}`}>
                    {associate.entity}
                  </Badge>
                  {associate.status === "inactive" && (
                    <Badge variant="secondary" className="text-xs bg-gray-100 text-gray-600">Inactive</Badge>
                  )}
                </div>
              </div>
              <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => deleteMutation.mutate(associate.id)} data-testid={`button-delete-associate-${associate.id}`}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>

            <div className="space-y-1">
              {associate.email && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <a href={`mailto:${associate.email}`} className="truncate hover:underline" data-testid={`text-associate-email-${associate.id}`}>
                    {associate.email}
                  </a>
                </div>
              )}
              {associate.phone && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <a href={`tel:${associate.phone}`} className="hover:underline" data-testid={`text-associate-phone-${associate.id}`}>
                    {associate.phone}
                  </a>
                </div>
              )}
              {associate.address && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate" data-testid={`text-associate-address-${associate.id}`}>{associate.address}</span>
                </div>
              )}
            </div>

            {associate.bio && (
              <p className="text-xs text-muted-foreground line-clamp-2 pt-1" data-testid={`text-associate-bio-${associate.id}`}>
                {associate.bio}
              </p>
            )}

            <div className="flex items-center gap-1 border-t pt-2 mt-2">
              <button
                className={`px-3 py-1.5 text-xs font-medium border-b-2 transition-colors ${activeTab === "projects" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                onClick={() => setActiveTab(activeTab === "projects" ? null : "projects")}
                data-testid={`tab-projects-${associate.id}`}
              >
                <FolderKanban className="w-3 h-3 inline mr-1" />Projects
              </button>
              <button
                className={`px-3 py-1.5 text-xs font-medium border-b-2 transition-colors ${activeTab === "invoices" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                onClick={() => setActiveTab(activeTab === "invoices" ? null : "invoices")}
                data-testid={`tab-invoices-${associate.id}`}
              >
                <Receipt className="w-3 h-3 inline mr-1" />Invoices
              </button>
              <button
                className={`px-3 py-1.5 text-xs font-medium border-b-2 transition-colors ${activeTab === "time" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                onClick={() => setActiveTab(activeTab === "time" ? null : "time")}
                data-testid={`tab-time-${associate.id}`}
              >
                <Clock className="w-3 h-3 inline mr-1" />Time
              </button>
              <button
                className={`px-3 py-1.5 text-xs font-medium border-b-2 transition-colors ${activeTab === "edit" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                onClick={() => setActiveTab(activeTab === "edit" ? null : "edit")}
                data-testid={`tab-edit-${associate.id}`}
              >
                <Pencil className="w-3 h-3 inline mr-1" />Edit
              </button>
            </div>

            {activeTab === "projects" && <AssociateProjects associateId={associate.id} />}
            {activeTab === "invoices" && <AssociateInvoices associateId={associate.id} />}
            {activeTab === "time" && <AssociateTimeTracking associate={associate} />}
            {activeTab === "edit" && (
              <div className="pt-2">
                <AssociateForm associate={associate} onSuccess={() => setActiveTab(null)} />
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Associates() {
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  const { data: associatesList = [], isLoading } = useQuery<Associate[]>({
    queryKey: ["/api/associates"],
  });

  const filtered = associatesList.filter(a => {
    const matchesSearch = a.name.toLowerCase().includes(search.toLowerCase()) ||
      (a.email || "").toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === "all" || a.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const owners = filtered.filter(a => a.role === "Owner");
  const others = filtered.filter(a => a.role !== "Owner");

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-associates-title">Associates</h1>
          <p className="text-sm text-muted-foreground mt-1">Independent contractors and company owners</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-associate"><Plus className="w-4 h-4 mr-2" />Add Associate</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>New Associate</DialogTitle></DialogHeader>
            <AssociateForm onSuccess={() => setCreateOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search associates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search-associates"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-44" data-testid="select-role-filter">
            <SelectValue placeholder="Filter by role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="Owner">Owners</SelectItem>
            <SelectItem value="Senior Associate">Senior Associates</SelectItem>
            <SelectItem value="Associate">Associates</SelectItem>
            <SelectItem value="Bookkeeper">Bookkeepers</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <UserCheck className="h-12 w-12 mb-4 opacity-30" />
          <p className="text-lg font-medium mb-1">No associates found</p>
          <p className="text-sm">Add your first associate to get started</p>
        </div>
      ) : (
        <div className="space-y-6">
          {owners.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500" />
                Company Owners
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {owners.map((associate) => (
                  <AssociateCard key={associate.id} associate={associate} />
                ))}
              </div>
            </div>
          )}

          {others.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <User className="w-4 h-4" />
                Team Members
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {others.map((associate) => (
                  <AssociateCard key={associate.id} associate={associate} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
