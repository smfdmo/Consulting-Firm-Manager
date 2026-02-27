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
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ImageUpload } from "@/components/image-upload";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Search, Mail, Phone, MapPin, Building2, Globe, User, FileText, DollarSign, Star, Trash2, Pencil, UserPlus, Link2, Copy, LinkIcon, ChevronRight, FolderKanban, ChevronDown, ListTodo, Calendar, CalendarClock } from "lucide-react";
import { getStatusColor, formatCurrency, formatDate, getPriorityColor } from "@/lib/formatters";
import { useLocation } from "wouter";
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

const clientFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  contactName: z.string().optional().default(""),
  contactTitle: z.string().optional().default(""),
  contactEmail: z.string().optional().default(""),
  contactPhone: z.string().optional().default(""),
  address: z.string().optional().default(""),
  website: z.string().optional().default(""),
  logoUrl: z.string().optional().default(""),
  billingTerms: z.string().optional().default(""),
  notes: z.string().optional().default(""),
  contractStatus: z.string().default("prospect"),
});

type ClientFormValues = z.infer<typeof clientFormSchema>;

const contactFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  title: z.string().optional().default(""),
  email: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  isPrimary: z.boolean().default(false),
  notes: z.string().optional().default(""),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

function ContactForm({ clientId, contact, onSuccess }: { clientId: number; contact?: Contact | null; onSuccess: () => void }) {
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
              <FormControl><Input {...field} data-testid="input-contact-name" /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="title" render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl><Input {...field} placeholder="e.g., Fire Chief" data-testid="input-contact-title" /></FormControl>
            </FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="email" render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl><Input type="email" {...field} data-testid="input-contact-email" /></FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="phone" render={({ field }) => (
            <FormItem>
              <FormLabel>Phone</FormLabel>
              <FormControl><Input {...field} data-testid="input-contact-phone" /></FormControl>
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="isPrimary" render={({ field }) => (
          <FormItem className="flex flex-row items-center gap-2 space-y-0">
            <FormControl>
              <Checkbox checked={field.value} onCheckedChange={field.onChange} data-testid="checkbox-is-primary" />
            </FormControl>
            <FormLabel className="text-sm font-normal">Primary contact</FormLabel>
          </FormItem>
        )} />
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem>
            <FormLabel>Notes</FormLabel>
            <FormControl><Textarea {...field} data-testid="input-contact-notes" /></FormControl>
          </FormItem>
        )} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-contact">
            {contact ? "Update" : "Add"} Contact
          </Button>
        </div>
      </form>
    </Form>
  );
}

function ClientContacts({ clientId }: { clientId: number }) {
  const [addOpen, setAddOpen] = useState(false);
  const [editContact, setEditContact] = useState<Contact | null>(null);
  const { toast } = useToast();

  const { data: contactsList = [] } = useQuery<Contact[]>({
    queryKey: ["/api/clients", clientId, "contacts"],
    queryFn: async () => {
      const res = await fetch(`/api/clients/${clientId}/contacts`);
      if (!res.ok) throw new Error("Failed to fetch contacts");
      return res.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/contacts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients", clientId, "contacts"] });
      toast({ title: "Contact removed" });
    },
  });

  const primary = contactsList.filter(c => c.isPrimary);
  const others = contactsList.filter(c => !c.isPrimary);
  const sorted = [...primary, ...others];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
          <User className="w-3 h-3" />
          Contacts ({contactsList.length})
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" data-testid={`button-add-contact-${clientId}`}>
              <UserPlus className="w-3 h-3 mr-1" />Add
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Add Contact</DialogTitle></DialogHeader>
            <ContactForm clientId={clientId} onSuccess={() => setAddOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {sorted.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">No contacts yet</p>
      ) : (
        <div className="space-y-2">
          {sorted.map((contact) => (
            <div key={contact.id} className="bg-muted/50 rounded-lg p-2.5 space-y-1" data-testid={`contact-${contact.id}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium truncate" data-testid={`text-contact-name-${contact.id}`}>{contact.name}</span>
                    {contact.isPrimary && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 shrink-0">
                        <Star className="w-2.5 h-2.5 mr-0.5" />Primary
                      </Badge>
                    )}
                  </div>
                  {contact.title && (
                    <p className="text-xs text-muted-foreground" data-testid={`text-contact-title-${contact.id}`}>{contact.title}</p>
                  )}
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <Dialog open={editContact?.id === contact.id} onOpenChange={(open) => !open && setEditContact(null)}>
                    <DialogTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setEditContact(contact)} data-testid={`button-edit-contact-${contact.id}`}>
                        <Pencil className="w-3 h-3" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader><DialogTitle>Edit Contact</DialogTitle></DialogHeader>
                      {editContact && <ContactForm clientId={clientId} contact={editContact} onSuccess={() => setEditContact(null)} />}
                    </DialogContent>
                  </Dialog>
                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => deleteMutation.mutate(contact.id)} data-testid={`button-delete-contact-${contact.id}`}>
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                {contact.email && (
                  <a href={`mailto:${contact.email}`} className="flex items-center gap-1 text-xs text-muted-foreground hover:underline" data-testid={`text-contact-email-${contact.id}`}>
                    <Mail className="w-3 h-3" />{contact.email}
                  </a>
                )}
                {contact.phone && (
                  <a href={`tel:${contact.phone}`} className="flex items-center gap-1 text-xs text-muted-foreground hover:underline" data-testid={`text-contact-phone-${contact.id}`}>
                    <Phone className="w-3 h-3" />{contact.phone}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ClientForm({ client, onSuccess }: { client?: Client | null; onSuccess: () => void }) {
  const { toast } = useToast();

  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: {
      name: client?.name || "",
      contactName: client?.contactName || "",
      contactTitle: client?.contactTitle || "",
      contactEmail: client?.contactEmail || "",
      contactPhone: client?.contactPhone || "",
      address: client?.address || "",
      website: client?.website || "",
      logoUrl: client?.logoUrl || "",
      billingTerms: client?.billingTerms || "",
      notes: client?.notes || "",
      contractStatus: client?.contractStatus || "prospect",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: ClientFormValues) => apiRequest("POST", "/api/clients", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      onSuccess();
      toast({ title: "Client created successfully" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: ClientFormValues) => apiRequest("PATCH", `/api/clients/${client!.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clients", client!.id] });
      onSuccess();
      toast({ title: "Client updated successfully" });
    },
  });

  function onSubmit(values: ClientFormValues) {
    const data = {
      ...values,
      contactName: values.contactName || null,
      contactTitle: values.contactTitle || null,
      contactEmail: values.contactEmail || null,
      contactPhone: values.contactPhone || null,
      logoUrl: values.logoUrl || null,
    };
    if (client) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium text-muted-foreground">Company Information</h3>
          <div className="border rounded-lg p-3 space-y-3">
            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem>
                <FormLabel>Company Name</FormLabel>
                <FormControl><Input {...field} data-testid="input-client-name" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="address" render={({ field }) => (
              <FormItem>
                <FormLabel>Address</FormLabel>
                <FormControl><Input {...field} placeholder="123 Main St, City, State ZIP" data-testid="input-address" /></FormControl>
              </FormItem>
            )} />
            <FormField control={form.control} name="website" render={({ field }) => (
              <FormItem>
                <FormLabel>Website</FormLabel>
                <FormControl><Input {...field} placeholder="https://..." data-testid="input-website" /></FormControl>
              </FormItem>
            )} />
            <FormField control={form.control} name="logoUrl" render={({ field }) => (
              <FormItem>
                <FormLabel>Logo</FormLabel>
                <FormControl>
                  <ImageUpload value={field.value || ""} onChange={field.onChange} placeholder="Upload logo or paste URL" testIdPrefix="client-logo" />
                </FormControl>
              </FormItem>
            )} />
            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="contractStatus" render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger data-testid="select-contract-status"><SelectValue /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="prospect">Prospect</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )} />
              <FormField control={form.control} name="billingTerms" render={({ field }) => (
                <FormItem>
                  <FormLabel>Billing Terms</FormLabel>
                  <FormControl><Input {...field} placeholder="e.g., Net 30" data-testid="input-billing-terms" /></FormControl>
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
                  <FormControl><Input {...field} placeholder="John Smith" data-testid="input-contact-name-primary" /></FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="contactTitle" render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl><Input {...field} placeholder="Fire Chief" data-testid="input-contact-title-primary" /></FormControl>
                </FormItem>
              )} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="contactEmail" render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl><Input type="email" {...field} placeholder="john@example.com" data-testid="input-contact-email-primary" /></FormControl>
                </FormItem>
              )} />
              <FormField control={form.control} name="contactPhone" render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone</FormLabel>
                  <FormControl><Input {...field} placeholder="(555) 123-4567" data-testid="input-contact-phone-primary" /></FormControl>
                </FormItem>
              )} />
            </div>
          </div>
        </div>

        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem>
            <FormLabel>Notes</FormLabel>
            <FormControl><Textarea {...field} placeholder="Additional information about this client..." data-testid="input-notes" /></FormControl>
          </FormItem>
        )} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending} data-testid="button-save-client">
            {client ? "Update" : "Create"} Client
          </Button>
        </div>
      </form>
    </Form>
  );
}

const clientProjectFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional().default(""),
  status: z.string().default("pipeline"),
  contractType: z.string().default("hourly"),
  budgetAmount: z.string().optional().default(""),
  hourlyRate: z.string().optional().default(""),
  monthlyBillingAmount: z.string().optional().default(""),
  startDate: z.string().optional().default(""),
  endDate: z.string().optional().default(""),
});

function ClientProjectForm({ clientId, onSuccess }: { clientId: number; onSuccess: () => void }) {
  const { toast } = useToast();
  const form = useForm<z.infer<typeof clientProjectFormSchema>>({
    resolver: zodResolver(clientProjectFormSchema),
    defaultValues: {
      name: "",
      description: "",
      status: "pipeline",
      contractType: "hourly",
      budgetAmount: "",
      hourlyRate: "",
      monthlyBillingAmount: "",
      startDate: "",
      endDate: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/projects", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects/client", clientId] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      onSuccess();
      toast({ title: "Project created" });
    },
  });

  function onSubmit(values: z.infer<typeof clientProjectFormSchema>) {
    createMutation.mutate({
      ...values,
      clientId,
      budgetAmount: values.budgetAmount || null,
      hourlyRate: values.hourlyRate || null,
      monthlyBillingAmount: values.monthlyBillingAmount || null,
      startDate: values.startDate || null,
      endDate: values.endDate || null,
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>Project Name</FormLabel><FormControl><Input {...field} data-testid={`input-new-project-name-${clientId}`} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem><FormLabel>Description</FormLabel><FormControl><Input {...field} data-testid={`input-new-project-desc-${clientId}`} /></FormControl></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-3">
          <FormField control={form.control} name="status" render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="pipeline">Pipeline</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="on hold">On Hold</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="contractType" render={({ field }) => (
            <FormItem>
              <FormLabel>Contract Type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="hourly">Hourly</SelectItem>
                  <SelectItem value="flat">Flat Fee</SelectItem>
                  <SelectItem value="retainer">Retainer</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="nte">Not to Exceed</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <FormField control={form.control} name="budgetAmount" render={({ field }) => (
            <FormItem><FormLabel>Budget</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="hourlyRate" render={({ field }) => (
            <FormItem><FormLabel>Hourly Rate</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="monthlyBillingAmount" render={({ field }) => (
            <FormItem><FormLabel>Monthly</FormLabel><FormControl><Input type="number" step="0.01" {...field} placeholder="$/mo" /></FormControl></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FormField control={form.control} name="startDate" render={({ field }) => (
            <FormItem><FormLabel>Start Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="endDate" render={({ field }) => (
            <FormItem><FormLabel>End Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl></FormItem>
          )} />
        </div>
        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={createMutation.isPending} data-testid={`button-save-new-project-${clientId}`}>
            Create Project
          </Button>
        </div>
      </form>
    </Form>
  );
}

function ProjectTaskOrder({ projectId }: { projectId: number }) {
  const [taskTitle, setTaskTitle] = useState("");
  const { toast } = useToast();

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks/project", projectId],
  });

  const createMutation = useMutation({
    mutationFn: (title: string) => apiRequest("POST", "/api/tasks", { title, projectId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks/project", projectId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setTaskTitle("");
      toast({ title: "Task added" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      apiRequest("PATCH", `/api/tasks/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks/project", projectId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/tasks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks/project", projectId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Task removed" });
    },
  });

  const openTasks = tasks.filter(t => t.status !== "done");
  const doneTasks = tasks.filter(t => t.status === "done");

  return (
    <div className="space-y-2 pt-2">
      <div className="flex items-center gap-2">
        <Input
          placeholder="Add task..."
          value={taskTitle}
          onChange={(e) => setTaskTitle(e.target.value)}
          className="h-7 text-xs flex-1"
          data-testid={`input-task-order-${projectId}`}
          onKeyDown={(e) => {
            if (e.key === "Enter" && taskTitle.trim()) createMutation.mutate(taskTitle.trim());
          }}
        />
        <Button
          size="sm"
          className="h-7 text-xs px-2"
          disabled={!taskTitle.trim() || createMutation.isPending}
          onClick={() => createMutation.mutate(taskTitle.trim())}
          data-testid={`button-add-task-order-${projectId}`}
        >
          <Plus className="w-3 h-3" />
        </Button>
      </div>

      {tasks.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">No tasks yet</p>
      ) : (
        <div className="space-y-0.5">
          {openTasks.map(task => (
            <div key={task.id} className="flex items-center gap-2 py-0.5 group" data-testid={`task-order-item-${task.id}`}>
              <Checkbox
                checked={false}
                className="h-3.5 w-3.5"
                onCheckedChange={() => toggleMutation.mutate({ id: task.id, status: "done" })}
                data-testid={`checkbox-task-${task.id}`}
              />
              <span className="text-xs truncate flex-1">{task.title}</span>
              {task.priority && task.priority !== "medium" && (
                <Badge variant="secondary" className={`text-[10px] px-1 py-0 ${getPriorityColor(task.priority)}`}>{task.priority}</Badge>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100"
                onClick={() => deleteMutation.mutate(task.id)}
                data-testid={`button-delete-task-${task.id}`}
              >
                <Trash2 className="w-2.5 h-2.5" />
              </Button>
            </div>
          ))}
          {doneTasks.map(task => (
            <div key={task.id} className="flex items-center gap-2 py-0.5 group" data-testid={`task-order-done-${task.id}`}>
              <Checkbox
                checked={true}
                className="h-3.5 w-3.5"
                onCheckedChange={() => toggleMutation.mutate({ id: task.id, status: "todo" })}
                data-testid={`checkbox-task-done-${task.id}`}
              />
              <span className="text-xs truncate flex-1 line-through text-muted-foreground">{task.title}</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100"
                onClick={() => deleteMutation.mutate(task.id)}
                data-testid={`button-delete-task-done-${task.id}`}
              >
                <Trash2 className="w-2.5 h-2.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ClientProjects({ clientId }: { clientId: number }) {
  const [addOpen, setAddOpen] = useState(false);
  const [expandedProject, setExpandedProject] = useState<number | null>(null);
  const [showTaskOrder, setShowTaskOrder] = useState<number | null>(null);
  const [, navigate] = useLocation();

  const { data: projects = [] } = useQuery<Project[]>({
    queryKey: ["/api/projects/client", clientId],
  });

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
          <FolderKanban className="w-3 h-3" />
          Projects ({projects.length})
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" data-testid={`button-add-project-${clientId}`}>
              <Plus className="w-3 h-3 mr-1" />Add
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>New Project</DialogTitle></DialogHeader>
            <ClientProjectForm clientId={clientId} onSuccess={() => setAddOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {projects.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">No projects yet</p>
      ) : (
        <div className="space-y-1.5">
          {projects.map((project) => {
            const isExpanded = expandedProject === project.id;
            const isTaskOrderOpen = showTaskOrder === project.id;

            return (
              <div
                key={project.id}
                className="bg-muted/50 rounded-lg overflow-hidden"
                data-testid={`project-card-${project.id}`}
              >
                <button
                  className="w-full flex items-center gap-2 p-2.5 text-left transition-colors"
                  onClick={() => setExpandedProject(isExpanded ? null : project.id)}
                  data-testid={`button-toggle-project-${project.id}`}
                >
                  <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform ${isExpanded ? "" : "-rotate-90"}`} />
                  <FolderKanban className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <span className="text-sm font-medium truncate flex-1">{project.name}</span>
                  <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 h-4 shrink-0 ${getStatusColor(project.status || "pipeline")}`}>
                    {project.status}
                  </Badge>
                </button>

                {isExpanded && (
                  <div className="px-2.5 pb-2.5 space-y-2">
                    <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                      <Badge variant="outline" className="text-[10px]">{project.contractType}</Badge>
                      {project.budgetAmount && (
                        <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />{formatCurrency(project.budgetAmount)}</span>
                      )}
                      {project.hourlyRate && (
                        <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />${project.hourlyRate}/hr</span>
                      )}
                      {project.monthlyBillingAmount && (
                        <span className="flex items-center gap-1"><CalendarClock className="w-3 h-3" />{formatCurrency(project.monthlyBillingAmount)}/mo</span>
                      )}
                      {project.startDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />{formatDate(project.startDate)} – {project.endDate ? formatDate(project.endDate) : "Ongoing"}
                        </span>
                      )}
                    </div>
                    {project.description && (
                      <p className="text-xs text-muted-foreground">{project.description}</p>
                    )}

                    <div className="flex items-center gap-1.5 pt-1">
                      <Button
                        variant={isTaskOrderOpen ? "secondary" : "outline"}
                        size="sm"
                        className="h-6 px-2 text-xs"
                        onClick={() => setShowTaskOrder(isTaskOrderOpen ? null : project.id)}
                        data-testid={`button-task-order-tab-${project.id}`}
                      >
                        <ListTodo className="w-3 h-3 mr-1" />Task Order
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-6 px-2 text-xs"
                        onClick={() => navigate(`/projects/${project.id}`)}
                        data-testid={`button-view-project-${project.id}`}
                      >
                        <ChevronRight className="w-3 h-3 mr-1" />Details
                      </Button>
                    </div>

                    {isTaskOrderOpen && <ProjectTaskOrder projectId={project.id} />}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Clients() {
  const [, navigate] = useLocation();
  const [createOpen, setCreateOpen] = useState(false);
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  const { data: clients = [], isLoading } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/clients/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Client deleted" });
    },
  });

  const generatePortalMutation = useMutation({
    mutationFn: (id: number) => apiRequest("POST", `/api/clients/${id}/generate-portal-token`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Portal link generated" });
    },
  });

  const revokePortalMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/clients/${id}/portal-token`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      toast({ title: "Portal link revoked" });
    },
  });

  function copyPortalLink(token: string) {
    const url = `${window.location.origin}/portal/${token}`;
    navigator.clipboard.writeText(url);
    toast({ title: "Portal link copied to clipboard" });
  }

  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-48" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-clients-title">Clients</h1>
          <p className="text-sm text-muted-foreground mt-1">SPS external client relationships</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-client"><Plus className="w-4 h-4 mr-2" />Add Client</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>New Client</DialogTitle></DialogHeader>
            <ClientForm onSuccess={() => setCreateOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search clients..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          data-testid="input-search-clients"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Building2 className="h-12 w-12 mb-4 opacity-30" />
          <p className="text-lg font-medium mb-1">No clients found</p>
          <p className="text-sm">Add your first client to get started</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((client) => {
            const logo = clientLogos[client.name];
            return (
              <Card
                key={client.id}
                className="hover-elevate cursor-pointer transition-colors hover:border-primary/30"
                data-testid={`card-client-${client.id}`}
                onClick={() => navigate(`/clients/${client.id}`)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {logo ? (
                        <img
                          src={logo}
                          alt={`${client.name} logo`}
                          className="w-10 h-10 rounded-md object-contain shrink-0 bg-white border"
                          data-testid={`img-logo-${client.id}`}
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center shrink-0">
                          <Building2 className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <CardTitle className="text-base font-semibold truncate text-primary" data-testid={`text-client-name-${client.id}`}>
                          {client.name}
                        </CardTitle>
                        <Badge variant="secondary" className={`mt-1 text-xs ${getStatusColor(client.contractStatus || "prospect")}`}>
                          {client.contractStatus}
                        </Badge>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 mt-1" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div onClick={(e) => e.stopPropagation()}>
                    <ClientContacts clientId={client.id} />
                  </div>

                  <div onClick={(e) => e.stopPropagation()}>
                    <ClientProjects clientId={client.id} />
                  </div>

                  <div className="space-y-1.5">
                    {client.address && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate" data-testid={`text-address-${client.id}`}>{client.address}</span>
                      </div>
                    )}
                    {client.website && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <a href={client.website.startsWith("http") ? client.website : `https://${client.website}`} target="_blank" rel="noopener noreferrer" className="truncate hover:underline transition-colors" onClick={(e) => e.stopPropagation()} data-testid={`text-website-${client.id}`}>
                          {client.website}
                        </a>
                      </div>
                    )}
                  </div>

                  {(client.billingTerms || client.notes) && (
                    <div className="border-t pt-2 space-y-1.5">
                      {client.billingTerms && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <DollarSign className="w-3 h-3 shrink-0" />
                          <span data-testid={`text-billing-${client.id}`}>Billing: {client.billingTerms}</span>
                        </div>
                      )}
                      {client.notes && (
                        <div className="flex items-start gap-2 text-xs text-muted-foreground">
                          <FileText className="w-3 h-3 shrink-0 mt-0.5" />
                          <span className="line-clamp-2" data-testid={`text-notes-${client.id}`}>{client.notes}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1 flex-wrap" onClick={(e) => e.stopPropagation()}>
                    <Dialog open={editClient?.id === client.id} onOpenChange={(open) => !open && setEditClient(null)}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" onClick={() => setEditClient(client)} data-testid={`button-edit-client-${client.id}`}>
                          Edit
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                        <DialogHeader><DialogTitle>Edit Client</DialogTitle></DialogHeader>
                        {editClient && <ClientForm client={editClient} onSuccess={() => setEditClient(null)} />}
                      </DialogContent>
                    </Dialog>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteMutation.mutate(client.id)}
                      data-testid={`button-delete-client-${client.id}`}
                    >
                      Delete
                    </Button>
                    {client.portalToken ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => copyPortalLink(client.portalToken!)}
                          data-testid={`button-copy-portal-${client.id}`}
                        >
                          <Copy className="w-3.5 h-3.5 mr-1" />Portal Link
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => revokePortalMutation.mutate(client.id)}
                          className="text-muted-foreground"
                          data-testid={`button-revoke-portal-${client.id}`}
                        >
                          Revoke
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => generatePortalMutation.mutate(client.id)}
                        data-testid={`button-generate-portal-${client.id}`}
                      >
                        <LinkIcon className="w-3.5 h-3.5 mr-1" />Portal
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
