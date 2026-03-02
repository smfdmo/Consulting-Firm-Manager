import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ImageUpload } from "@/components/image-upload";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  ArrowLeft, Plus, Calendar, DollarSign, MapPin, Globe, Mail, Phone,
  FolderKanban, ListTodo, Users, FileText, Trash2, Clock, Building2, Upload, Loader2,
  Pencil, UserPlus, Star, ChevronRight, ChevronDown, ArrowUp, ArrowDown, Target, Shield, ClipboardList,
} from "lucide-react";
import { getStatusColor, formatCurrency, formatDate, getPriorityColor, formatPhoneNumber } from "@/lib/formatters";
import { Link, useRoute } from "wouter";
import type { Client, Contact, Project, Task } from "@shared/schema";

import apTritonLogo from "@assets/image_1772154110057.jpeg";
import lindaFireLogo from "@assets/MagicEraser_260201_195444_1772154165379.png";
import fdacLogo from "@assets/fdac_logo_1772154199546.jpg";
import placerCountyLogo from "@assets/PCFD_Logo_1772154247272.png";
import csfaLogo from "@assets/image_1772154299532.png";
import sacFireLogo from "@assets/image_1772154335732.jpeg";
import cameronParkLogo from "@assets/image_1772154383054.jpeg";
import folsomLogo from "@assets/image_1772154401055.png";
import tribalFireLogo from "@assets/RedHawk_Logo_Transparent_1772154541122.png";
import spsLogo from "@assets/fulllogo_transparent_nobuffer_copy_1772156313728.png";

const clientLogos: Record<string, string> = {
  "AP Triton": apTritonLogo,
  "Linda Fire District": lindaFireLogo,
  "FDAC": fdacLogo,
  "Placer County": placerCountyLogo,
  "CSFA": csfaLogo,
  "Sacramento Fire Department": sacFireLogo,
  "Cameron Park": cameronParkLogo,
  "Folsom": folsomLogo,
  "Tribal Fire": tribalFireLogo,
  "Strategic Public Safety Solutions": spsLogo,
};

function parseTasksFromFile(content: string, filename: string): string[] {
  const ext = filename.toLowerCase().split(".").pop();
  if (ext === "csv") {
    const lines = content.split(/\r?\n/).filter(l => l.trim());
    if (lines.length === 0) return [];
    const header = lines[0].toLowerCase();
    const hasHeader = header.includes("task") || header.includes("title") || header.includes("name");
    return (hasHeader ? lines.slice(1) : lines).map(line => line.split(",").map(p => p.trim().replace(/^["']|["']$/g, ""))[0]).filter(t => t.length > 0);
  }
  if (ext === "json") {
    try {
      const parsed = JSON.parse(content);
      const arr = Array.isArray(parsed) ? parsed : parsed.tasks || parsed.items || [];
      return arr.map((item: any) => typeof item === "string" ? item : item.title || item.name || item.task || "").filter((t: string) => t.length > 0);
    } catch { return []; }
  }
  return content.split(/\r?\n/).map(l => l.replace(/^[-*•●◦▪▸▹►\d.)\]]+\s*/, "").trim()).filter(l => l.length > 0);
}

function ProjectTasksExpanded({ project }: { project: Project }) {
  const [showForm, setShowForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks", project.id],
    queryFn: async () => {
      const res = await fetch(`/api/tasks?projectId=${project.id}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: (title: string) => apiRequest("POST", "/api/tasks", { title, projectId: project.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", project.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/today"] });
      setTaskTitle("");
      setShowForm(false);
      toast({ title: "Task created" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiRequest("PATCH", `/api/tasks/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", project.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/today"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/tasks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", project.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Task deleted" });
    },
  });

  const openTasks = tasks.filter(t => t.status !== "done");
  const doneTasks = tasks.filter(t => t.status === "done");

  return (
    <div className="space-y-3" data-testid={`project-tasks-expanded-${project.id}`}>
      <div className="flex items-center justify-between">
        <div>
          {project.description && <p className="text-sm text-muted-foreground">{project.description}</p>}
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1 flex-wrap">
            {project.budgetAmount && <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />{formatCurrency(project.budgetAmount)}</span>}
            {project.monthlyBillingAmount && <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />{formatCurrency(project.monthlyBillingAmount)}/mo</span>}
            {project.hourlyRate && <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />${project.hourlyRate}/hr</span>}
            <span className="flex items-center gap-1"><ListTodo className="w-3 h-3" />{openTasks.length} open{doneTasks.length > 0 && `, ${doneTasks.length} done`}</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <input
            type="file"
            accept=".txt,.csv,.json,.md"
            className="hidden"
            id={`upload-client-tasks-${project.id}`}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setUploading(true);
              try {
                const content = await file.text();
                const parsed = parseTasksFromFile(content, file.name);
                if (parsed.length === 0) {
                  toast({ title: "No tasks found", variant: "destructive" });
                  setUploading(false); e.target.value = ""; return;
                }
                const res = await apiRequest("POST", "/api/tasks/bulk", { projectId: project.id, tasks: parsed });
                const result = await res.json();
                queryClient.invalidateQueries({ queryKey: ["/api/tasks", project.id] });
                queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
                queryClient.invalidateQueries({ queryKey: ["/api/today"] });
                toast({ title: `${result.count} tasks imported` });
              } catch { toast({ title: "Upload failed", variant: "destructive" }); }
              setUploading(false); e.target.value = "";
            }}
          />
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" disabled={uploading}
            onClick={() => document.getElementById(`upload-client-tasks-${project.id}`)?.click()}
            data-testid={`button-upload-client-tasks-${project.id}`}
          >
            {uploading ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Upload className="w-3 h-3 mr-1" />}Upload
          </Button>
          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs"
            onClick={() => setShowForm(!showForm)}
            data-testid={`button-add-client-task-${project.id}`}
          >
            <Plus className="w-3 h-3 mr-1" />Add Task
          </Button>
          <Link href={`/strategic-plan/${project.id}`}>
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" data-testid={`link-strategic-plan-${project.id}`}>
              <Target className="w-3 h-3 mr-1" />Strategic Plan
            </Button>
          </Link>
          <Link href={`/projects/${project.id}/data-collection`}>
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" data-testid={`link-data-collection-${project.id}`}>
              <ClipboardList className="w-3 h-3 mr-1" />Data Collection
            </Button>
          </Link>
          <Link href={`/projects/${project.id}`}>
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" data-testid={`link-client-project-${project.id}`}>
              <FolderKanban className="w-3 h-3 mr-1" />Full View
            </Button>
          </Link>
        </div>
      </div>

      {showForm && (
        <div className="flex gap-2">
          <Input placeholder="Task title..." value={taskTitle} onChange={e => setTaskTitle(e.target.value)}
            className="h-7 text-xs" data-testid={`input-client-task-${project.id}`} autoFocus
            onKeyDown={e => { if (e.key === "Enter" && taskTitle.trim()) createMutation.mutate(taskTitle.trim()); if (e.key === "Escape") setShowForm(false); }}
          />
          <Button size="sm" className="h-7 text-xs px-2" disabled={!taskTitle.trim() || createMutation.isPending}
            onClick={() => createMutation.mutate(taskTitle.trim())} data-testid={`button-save-client-task-${project.id}`}
          >Add</Button>
        </div>
      )}

      {openTasks.length > 0 && (
        <div className="space-y-0.5">
          {openTasks.map(task => (
            <div key={task.id} className="flex items-center gap-2 py-1 px-1 rounded hover:bg-muted/50" data-testid={`client-task-${task.id}`}>
              <Checkbox checked={false} className="h-3.5 w-3.5"
                onCheckedChange={() => toggleMutation.mutate({ id: task.id, status: "done" })}
              />
              <span className="text-xs flex-1 truncate">{task.title}</span>
              {task.priority && task.priority !== "medium" && (
                <Badge variant="secondary" className={`text-[10px] px-1 py-0 ${getPriorityColor(task.priority)}`}>{task.priority}</Badge>
              )}
              {task.dueDate && <span className="text-[10px] text-muted-foreground flex items-center gap-0.5"><Calendar className="w-2.5 h-2.5" />{formatDate(task.dueDate)}</span>}
              <Select value={task.status || "todo"} onValueChange={val => toggleMutation.mutate({ id: task.id, status: val })}>
                <SelectTrigger className="w-24 h-5 text-[10px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => deleteMutation.mutate(task.id)}>
                <Trash2 className="w-2.5 h-2.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {doneTasks.length > 0 && (
        <div className="border-t pt-1">
          <p className="text-[10px] font-medium text-muted-foreground mb-1">Completed ({doneTasks.length})</p>
          {doneTasks.slice(0, 3).map(task => (
            <div key={task.id} className="flex items-center gap-2 py-0.5 px-1 opacity-50">
              <Checkbox checked={true} className="h-3.5 w-3.5"
                onCheckedChange={() => toggleMutation.mutate({ id: task.id, status: "todo" })}
              />
              <span className="text-xs line-through flex-1">{task.title}</span>
            </div>
          ))}
          {doneTasks.length > 3 && <p className="text-[10px] text-muted-foreground pl-5">+{doneTasks.length - 3} more</p>}
        </div>
      )}

      {openTasks.length === 0 && doneTasks.length === 0 && !showForm && (
        <p className="text-xs text-muted-foreground text-center py-2">No tasks yet</p>
      )}
    </div>
  );
}

const clientFormSchema = z.object({
  clientNumber: z.string().optional().default(""),
  name: z.string().min(1, "Name is required"),
  contactName: z.string().optional().default(""),
  contactTitle: z.string().optional().default(""),
  contactEmail: z.string().optional().default(""),
  contactPhone: z.string().optional().default(""),
  address: z.string().optional().default(""),
  website: z.string().optional().default(""),
  logoUrl: z.string().optional().default(""),
  billingTerms: z.string().optional().default(""),
  billingMethod: z.string().default("fixed"),
  notes: z.string().optional().default(""),
  contractStatus: z.string().default("prospect"),
});

type ClientFormValues = z.infer<typeof clientFormSchema>;

function EditClientForm({ client, onSuccess }: { client: Client; onSuccess: () => void }) {
  const { toast } = useToast();

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: {
      clientNumber: client.clientNumber || "",
      name: client.name || "",
      contactName: client.contactName || "",
      contactTitle: client.contactTitle || "",
      contactEmail: client.contactEmail || "",
      contactPhone: client.contactPhone || "",
      address: client.address || "",
      website: client.website || "",
      logoUrl: client.logoUrl || "",
      billingTerms: client.billingTerms || "",
      billingMethod: client.billingMethod || "fixed",
      notes: client.notes || "",
      contractStatus: client.contractStatus || "prospect",
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: ClientFormValues) => apiRequest("PATCH", `/api/clients/${client.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients", client.id] });
      onSuccess();
      toast({ title: "Client updated successfully" });
    },
  });

  function onSubmit(values: ClientFormValues) {
    const data = {
      ...values,
      clientNumber: values.clientNumber || null,
      contactName: values.contactName || null,
      contactTitle: values.contactTitle || null,
      contactEmail: values.contactEmail || null,
      contactPhone: values.contactPhone || null,
      logoUrl: values.logoUrl || null,
    };
    updateMutation.mutate(data);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
        <div className="space-y-1">
          <h3 className="text-sm font-medium text-muted-foreground">Company Information</h3>
          <div className="border rounded-lg p-3 space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <FormField control={form.control} name="clientNumber" render={({ field }) => (
                <FormItem>
                  <FormLabel>Client #</FormLabel>
                  <FormControl><Input {...field} placeholder="25-001" data-testid="input-edit-client-number" /></FormControl>
                </FormItem>
              )} />
              <div className="col-span-2">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Name</FormLabel>
                    <FormControl><Input {...field} data-testid="input-edit-client-name" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            </div>
            <FormField control={form.control} name="address" render={({ field }) => (
              <FormItem>
                <FormLabel>Address</FormLabel>
                <FormControl><Input {...field} placeholder="123 Main St, City, State ZIP" data-testid="input-edit-address" /></FormControl>
              </FormItem>
            )} />
            <FormField control={form.control} name="website" render={({ field }) => (
              <FormItem>
                <FormLabel>Website</FormLabel>
                <FormControl><Input {...field} placeholder="https://..." data-testid="input-edit-website" /></FormControl>
              </FormItem>
            )} />
            <FormField control={form.control} name="logoUrl" render={({ field }) => (
              <FormItem>
                <FormLabel>Logo</FormLabel>
                <FormControl>
                  <ImageUpload value={field.value || ""} onChange={field.onChange} placeholder="Upload logo or paste URL" testIdPrefix="edit-client-logo" />
                </FormControl>
              </FormItem>
            )} />
            <div className="grid grid-cols-3 gap-3">
              <FormField control={form.control} name="contractStatus" render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger data-testid="select-edit-contract-status"><SelectValue /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="prospect">Prospect</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )} />
              <FormField control={form.control} name="billingMethod" render={({ field }) => (
                <FormItem>
                  <FormLabel>Billing Method</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger data-testid="select-edit-billing-method"><SelectValue /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="fixed">Fixed Invoice</SelectItem>
                      <SelectItem value="time_materials">Time & Materials</SelectItem>
                      <SelectItem value="percentage_progress">% Progress</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )} />
              <FormField control={form.control} name="billingTerms" render={({ field }) => (
                <FormItem>
                  <FormLabel>Billing Terms</FormLabel>
                  <FormControl><Input {...field} placeholder="e.g., Net 30" data-testid="input-edit-billing-terms" /></FormControl>
                </FormItem>
              )} />
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <h3 className="text-sm font-medium text-muted-foreground">Primary Contact</h3>
          <div className="border rounded-lg p-3 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="contactName" render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl><Input {...field} placeholder="John Smith" data-testid="input-edit-contact-name" /></FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="contactTitle" render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl><Input {...field} placeholder="Fire Chief" data-testid="input-edit-contact-title" /></FormControl>
                </FormItem>
              )} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="contactEmail" render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl><Input type="email" {...field} placeholder="john@example.com" data-testid="input-edit-contact-email" /></FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="contactPhone" render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone</FormLabel>
                  <FormControl><Input {...field} onChange={e => field.onChange(formatPhoneNumber(e.target.value))} placeholder="555-123-4567" data-testid="input-edit-contact-phone" /></FormControl>
                </FormItem>
              )} />
            </div>
          </div>
        </div>

        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem>
            <FormLabel>Notes</FormLabel>
            <FormControl><Textarea {...field} placeholder="Additional information..." data-testid="input-edit-notes" /></FormControl>
          </FormItem>
        )} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" disabled={updateMutation.isPending} data-testid="button-save-edit-client">
            Update Client
          </Button>
        </div>
      </form>
    </Form>
  );
}

const contactFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  title: z.string().optional().default(""),
  email: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  isPrimary: z.boolean().default(false),
  notes: z.string().optional().default(""),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

function DetailContactForm({ clientId, contact, onSuccess }: { clientId: number; contact?: Contact | null; onSuccess: () => void }) {
  const { toast } = useToast();

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: contact?.name || "",
      title: contact?.title || "",
      email: contact?.email || "",
      phone: contact?.phone || "",
      isPrimary: contact?.isPrimary || false,
      notes: contact?.notes || "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: ContactFormValues) => apiRequest("POST", `/api/clients/${clientId}/contacts`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients", clientId, "contacts"] });
      onSuccess();
      toast({ title: "Contact added" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: ContactFormValues) => apiRequest("PATCH", `/api/contacts/${contact!.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients", clientId, "contacts"] });
      onSuccess();
      toast({ title: "Contact updated" });
    },
  });

  function onSubmit(values: ContactFormValues) {
    if (contact) {
      updateMutation.mutate(values);
    } else {
      createMutation.mutate(values);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl><Input {...field} data-testid="input-detail-contact-name" /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="title" render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl><Input {...field} placeholder="e.g., Fire Chief" data-testid="input-detail-contact-title" /></FormControl>
            </FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl><Input type="email" {...field} data-testid="input-detail-contact-email" /></FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="phone" render={({ field }) => (
            <FormItem>
              <FormLabel>Phone</FormLabel>
              <FormControl><Input {...field} onChange={e => field.onChange(formatPhoneNumber(e.target.value))} placeholder="555-123-4567" data-testid="input-detail-contact-phone" /></FormControl>
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="isPrimary" render={({ field }) => (
          <FormItem className="flex flex-row items-center gap-2 space-y-0">
            <FormControl>
              <Checkbox checked={field.value} onCheckedChange={field.onChange} data-testid="checkbox-detail-is-primary" />
            </FormControl>
            <FormLabel className="text-sm font-normal">Primary contact</FormLabel>
          </FormItem>
        )} />
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem>
            <FormLabel>Notes</FormLabel>
            <FormControl><Textarea {...field} data-testid="input-detail-contact-notes" /></FormControl>
          </FormItem>
        )} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-detail-contact">
            {contact ? "Update" : "Add"} Contact
          </Button>
        </div>
      </form>
    </Form>
  );
}

const newProjectSchema = z.object({
  name: z.string().min(1, "Project name is required"),
  projectType: z.string().default("other"),
  description: z.string().optional().default(""),
  contractType: z.string().default("fixed"),
  billingMethod: z.string().default("fixed"),
  budgetAmount: z.string().optional().default(""),
  status: z.string().default("active"),
});

type NewProjectValues = z.infer<typeof newProjectSchema>;

function NewProjectForm({ clientId, onSuccess }: { clientId: number; onSuccess: () => void }) {
  const { toast } = useToast();

  const form = useForm<NewProjectValues>({
    resolver: zodResolver(newProjectSchema),
    defaultValues: {
      name: "",
      projectType: "other",
      description: "",
      contractType: "fixed",
      billingMethod: "fixed",
      budgetAmount: "",
      status: "active",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/projects", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      onSuccess();
      toast({ title: "Project created" });
    },
  });

  function onSubmit(values: NewProjectValues) {
    createMutation.mutate({
      name: values.name,
      clientId,
      projectType: values.projectType,
      description: values.description || null,
      contractType: values.contractType,
      billingMethod: values.billingMethod,
      budgetAmount: values.budgetAmount || null,
      status: values.status,
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem>
            <FormLabel>Project Name</FormLabel>
            <FormControl><Input {...field} placeholder="e.g., Vallejo Casino Project" data-testid="input-new-project-name" /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="projectType" render={({ field }) => (
          <FormItem>
            <FormLabel>Project Type</FormLabel>
            <Select value={field.value} onValueChange={field.onChange}>
              <FormControl><SelectTrigger data-testid="select-new-project-type"><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem value="strategic_plan">Strategic Plan</SelectItem>
                <SelectItem value="standards_of_cover">Standards of Cover</SelectItem>
                <SelectItem value="community_risk_assessment">Community Risk Assessment</SelectItem>
                <SelectItem value="fire_department_assessment">Fire Department Assessment</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
            {field.value !== "other" && (
              <p className="text-xs text-muted-foreground">Tasks will be auto-generated based on the selected project type.</p>
            )}
          </FormItem>
        )} />
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem>
            <FormLabel>Description</FormLabel>
            <FormControl><Textarea {...field} placeholder="Brief project description..." data-testid="input-new-project-description" /></FormControl>
          </FormItem>
        )} />
        <div className="grid grid-cols-2 gap-3">
          <FormField control={form.control} name="contractType" render={({ field }) => (
            <FormItem>
              <FormLabel>Contract Type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger data-testid="select-new-project-contract"><SelectValue /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="fixed">Fixed</SelectItem>
                  <SelectItem value="time_materials">Time & Materials</SelectItem>
                  <SelectItem value="retainer">Retainer</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="billingMethod" render={({ field }) => (
            <FormItem>
              <FormLabel>Billing Method</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger data-testid="select-new-project-billing"><SelectValue /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="fixed">Fixed Invoice</SelectItem>
                  <SelectItem value="time_materials">Time & Materials</SelectItem>
                  <SelectItem value="percentage_progress">% Progress</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FormField control={form.control} name="budgetAmount" render={({ field }) => (
            <FormItem>
              <FormLabel>Budget Amount</FormLabel>
              <FormControl><Input {...field} placeholder="0.00" data-testid="input-new-project-budget" /></FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="status" render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger data-testid="select-new-project-status"><SelectValue /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="pipeline">Pipeline</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="on-hold">On Hold</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-new-project">
            Create Project
          </Button>
        </div>
      </form>
    </Form>
  );
}

export default function ClientDetail() {
  const [, params] = useRoute("/clients/:id");
  const clientId = Number(params?.id);
  const { toast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [addProjectOpen, setAddProjectOpen] = useState(false);
  const [editContact, setEditContact] = useState<Contact | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);

  const { data: client, isLoading } = useQuery<Client>({
    queryKey: ["/api/clients", clientId],
    queryFn: async () => {
      const res = await fetch(`/api/clients/${clientId}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!clientId,
  });

  const { data: contacts = [] } = useQuery<Contact[]>({
    queryKey: ["/api/clients", clientId, "contacts"],
    queryFn: async () => {
      const res = await fetch(`/api/clients/${clientId}/contacts`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!clientId,
  });

  const { data: allProjects = [] } = useQuery<Project[]>({ queryKey: ["/api/projects"] });
  const clientProjects = allProjects
    .filter(p => p.clientId === clientId)
    .sort((a, b) => {
      const aInactive = a.status === "completed" || a.status === "on-hold" || a.status === "inactive" ? 1 : 0;
      const bInactive = b.status === "completed" || b.status === "on-hold" || b.status === "inactive" ? 1 : 0;
      if (aInactive !== bInactive) return aInactive - bInactive;
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });

  const reorderMutation = useMutation({
    mutationFn: ({ id, sortOrder }: { id: number; sortOrder: number }) =>
      apiRequest("PATCH", `/api/projects/${id}`, { sortOrder }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
    },
  });

  function moveProject(idx: number, direction: "up" | "down") {
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= clientProjects.length) return;
    const current = clientProjects[idx];
    const swap = clientProjects[swapIdx];
    reorderMutation.mutate({ id: current.id, sortOrder: swapIdx });
    reorderMutation.mutate({ id: swap.id, sortOrder: idx });
  }

  const deleteContactMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/contacts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients", clientId, "contacts"] });
      toast({ title: "Contact removed" });
    },
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="p-6">
        <Link href="/clients" className="text-sm text-primary hover:underline flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" />Back to Clients
        </Link>
        <p className="mt-4 text-muted-foreground">Client not found.</p>
      </div>
    );
  }

  const logo = clientLogos[client.name];

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div>
        <Link href="/clients" className="text-sm text-primary hover:underline flex items-center gap-1 mb-3" data-testid="link-back-clients">
          <ArrowLeft className="w-4 h-4" />Back to Clients
        </Link>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            {logo || client.logoUrl ? (
              <img src={logo || client.logoUrl!} alt={client.name} className="w-14 h-14 rounded-lg object-contain bg-white border" />
            ) : (
              <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center">
                <Building2 className="w-7 h-7 text-muted-foreground" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-3">
                {client.clientNumber && <span className="text-lg text-muted-foreground" data-testid="text-client-number">{client.clientNumber}</span>}
                <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-client-detail-name">{client.name}</h1>
                <Badge variant="secondary" className={getStatusColor(client.contractStatus || "prospect")}>{client.contractStatus}</Badge>
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1 flex-wrap">
                {client.address && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{client.address}</span>}
                {client.website && (
                  <a href={client.website.startsWith("http") ? client.website : `https://${client.website}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:underline">
                    <Globe className="w-3.5 h-3.5" />{client.website}
                  </a>
                )}
                {client.billingTerms && <span className="flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" />{client.billingTerms}</span>}
              </div>
              {client.notes && <p className="text-sm text-muted-foreground mt-2">{client.notes}</p>}
            </div>
          </div>
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5" data-testid="button-edit-client-detail">
                <Pencil className="w-3.5 h-3.5" />Edit
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Edit Client</DialogTitle></DialogHeader>
              <EditClientForm client={client} onSuccess={() => setEditOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium flex items-center gap-2">
              <FolderKanban className="w-5 h-5" />
              Projects
              <Badge variant="secondary">{clientProjects.length}</Badge>
            </h2>
            <Dialog open={addProjectOpen} onOpenChange={setAddProjectOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5" data-testid="button-new-project">
                  <Plus className="w-3.5 h-3.5" />New Project
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader><DialogTitle>New Project</DialogTitle></DialogHeader>
                <NewProjectForm clientId={clientId} onSuccess={() => setAddProjectOpen(false)} />
              </DialogContent>
            </Dialog>
          </div>

          {clientProjects.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                <FolderKanban className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No projects yet for this client</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0">
                {clientProjects.map((project, idx) => {
                  const isSelected = selectedProjectId === project.id;
                  return (
                    <div key={project.id} className={idx < clientProjects.length - 1 ? "border-b" : ""}>
                      <div className="flex items-center">
                        <div className="flex flex-col border-r px-1 py-1">
                          <Button
                            variant="ghost" size="sm"
                            className="h-5 w-5 p-0"
                            disabled={idx === 0}
                            onClick={(e) => { e.stopPropagation(); moveProject(idx, "up"); }}
                            data-testid={`button-move-up-${project.id}`}
                          >
                            <ArrowUp className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost" size="sm"
                            className="h-5 w-5 p-0"
                            disabled={idx === clientProjects.length - 1}
                            onClick={(e) => { e.stopPropagation(); moveProject(idx, "down"); }}
                            data-testid={`button-move-down-${project.id}`}
                          >
                            <ArrowDown className="w-3 h-3" />
                          </Button>
                        </div>
                        <button
                          className="flex-1 flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/50 transition-colors"
                          onClick={() => setSelectedProjectId(isSelected ? null : project.id)}
                          data-testid={`button-select-project-${project.id}`}
                        >
                          {isSelected ? (
                            <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                          )}
                          <FolderKanban className="w-4 h-4 text-primary shrink-0" />
                          <span className="text-sm font-medium flex-1">{project.name}</span>
                          <Badge variant="secondary" className={`text-xs ${getStatusColor(project.status || "pipeline")}`}>{project.status}</Badge>
                          <Badge variant="outline" className="text-xs">{project.contractType}</Badge>
                        </button>
                      </div>
                      {isSelected && (
                        <div className="px-4 pb-4 pt-1 border-t bg-muted/20">
                          <ProjectTasksExpanded project={project} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card data-testid="card-client-contacts">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Contacts
                  <Badge variant="secondary" className="ml-1">{contacts.length + (client.contactName ? 1 : 0)}</Badge>
                </CardTitle>
                <Dialog open={addContactOpen} onOpenChange={setAddContactOpen}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs gap-1" data-testid="button-add-contact-detail">
                      <UserPlus className="w-3.5 h-3.5" />Add
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader><DialogTitle>Add Contact</DialogTitle></DialogHeader>
                    <DetailContactForm clientId={clientId} onSuccess={() => setAddContactOpen(false)} />
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {client.contactName && (
                <div className="pb-2 mb-2 border-b">
                  <div className="flex items-center gap-1.5">
                    <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                    <p className="text-sm font-medium">{client.contactName}</p>
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">Primary</Badge>
                  </div>
                  {client.contactTitle && <p className="text-xs text-muted-foreground ml-4">{client.contactTitle}</p>}
                  <div className="flex flex-col gap-1 mt-1 ml-4">
                    {client.contactEmail && <a href={`mailto:${client.contactEmail}`} className="text-xs text-muted-foreground flex items-center gap-1 hover:underline"><Mail className="w-3 h-3" />{client.contactEmail}</a>}
                    {client.contactPhone && <a href={`tel:${client.contactPhone}`} className="text-xs text-muted-foreground flex items-center gap-1 hover:underline"><Phone className="w-3 h-3" />{client.contactPhone}</a>}
                  </div>
                </div>
              )}
              {contacts.length === 0 && !client.contactName ? (
                <p className="text-sm text-muted-foreground text-center py-3">No contacts added</p>
              ) : (
                <div className="space-y-2">
                  {contacts.map(c => (
                    <div key={c.id} className="py-1.5 group" data-testid={`client-contact-${c.id}`}>
                      <div className="flex items-start justify-between">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-medium">{c.name}</p>
                            {c.isPrimary && <Badge variant="secondary" className="text-[10px] px-1">Primary</Badge>}
                          </div>
                          {c.title && <p className="text-xs text-muted-foreground">{c.title}</p>}
                          <div className="flex flex-col gap-0.5 mt-0.5">
                            {c.email && <a href={`mailto:${c.email}`} className="text-xs text-muted-foreground flex items-center gap-1 hover:underline"><Mail className="w-2.5 h-2.5" />{c.email}</a>}
                            {c.phone && <a href={`tel:${c.phone}`} className="text-xs text-muted-foreground flex items-center gap-1 hover:underline"><Phone className="w-2.5 h-2.5" />{c.phone}</a>}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Dialog open={editContact?.id === c.id} onOpenChange={(open) => !open && setEditContact(null)}>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setEditContact(c)} data-testid={`button-edit-detail-contact-${c.id}`}>
                                <Pencil className="w-3 h-3" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-md">
                              <DialogHeader><DialogTitle>Edit Contact</DialogTitle></DialogHeader>
                              {editContact && <DetailContactForm clientId={clientId} contact={editContact} onSuccess={() => setEditContact(null)} />}
                            </DialogContent>
                          </Dialog>
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => deleteContactMutation.mutate(c.id)} data-testid={`button-delete-detail-contact-${c.id}`}>
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Projects</span>
                <span className="font-medium">{clientProjects.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Active</span>
                <span className="font-medium">{clientProjects.filter(p => p.status === "active").length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Contacts</span>
                <span className="font-medium">{contacts.length + (client.contactName ? 1 : 0)}</span>
              </div>
              {client.billingTerms && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Billing</span>
                  <span className="font-medium">{client.billingTerms}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
