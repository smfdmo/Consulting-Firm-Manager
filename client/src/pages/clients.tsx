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
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Search, Mail, Phone, MapPin, Building2, Globe, User, FileText, DollarSign } from "lucide-react";
import { getStatusColor } from "@/lib/formatters";
import type { Client } from "@shared/schema";
import apTritonLogo from "@assets/image_1772154110057.jpeg";
import lindaFireLogo from "@assets/MagicEraser_260201_195444_1772154165379.png";
import fdacLogo from "@assets/fdac_logo_1772154199546.jpg";
import placerCountyLogo from "@assets/PCFD_Logo_1772154247272.png";
import csfaLogo from "@assets/image_1772154299532.png";
import sacFireLogo from "@assets/image_1772154335732.jpeg";
import cameronParkLogo from "@assets/image_1772154383054.jpeg";
import folsomLogo from "@assets/image_1772154401055.png";
import tribalFireLogo from "@assets/RedHawk_Logo_Transparent_1772154541122.png";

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
};

const clientFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  contactName: z.string().optional().default(""),
  contactTitle: z.string().optional().default(""),
  contactEmail: z.string().optional().default(""),
  contactPhone: z.string().optional().default(""),
  address: z.string().optional().default(""),
  website: z.string().optional().default(""),
  billingTerms: z.string().optional().default(""),
  notes: z.string().optional().default(""),
  contractStatus: z.string().default("prospect"),
});

type ClientFormValues = z.infer<typeof clientFormSchema>;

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
      onSuccess();
      toast({ title: "Client updated successfully" });
    },
  });

  function onSubmit(values: ClientFormValues) {
    if (client) {
      updateMutation.mutate(values);
    } else {
      createMutation.mutate(values);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem>
            <FormLabel>Company Name</FormLabel>
            <FormControl><Input {...field} data-testid="input-client-name" /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="contactName" render={({ field }) => (
            <FormItem>
              <FormLabel>Primary Contact Name</FormLabel>
              <FormControl><Input {...field} data-testid="input-contact-name" /></FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="contactTitle" render={({ field }) => (
            <FormItem>
              <FormLabel>Contact Title</FormLabel>
              <FormControl><Input {...field} placeholder="e.g., Fire Chief, Director" data-testid="input-contact-title" /></FormControl>
            </FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="contactEmail" render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl><Input type="email" {...field} data-testid="input-contact-email" /></FormControl>
            </FormItem>
          )} />
          <FormField control={form.control} name="contactPhone" render={({ field }) => (
            <FormItem>
              <FormLabel>Phone</FormLabel>
              <FormControl><Input {...field} data-testid="input-contact-phone" /></FormControl>
            </FormItem>
          )} />
        </div>
        <FormField control={form.control} name="address" render={({ field }) => (
          <FormItem>
            <FormLabel>Address</FormLabel>
            <FormControl><Input {...field} data-testid="input-address" /></FormControl>
          </FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="website" render={({ field }) => (
            <FormItem>
              <FormLabel>Website</FormLabel>
              <FormControl><Input {...field} placeholder="https://..." data-testid="input-website" /></FormControl>
            </FormItem>
          )} />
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
        </div>
        <FormField control={form.control} name="billingTerms" render={({ field }) => (
          <FormItem>
            <FormLabel>Billing Terms</FormLabel>
            <FormControl><Input {...field} placeholder="e.g., Net 30" data-testid="input-billing-terms" /></FormControl>
          </FormItem>
        )} />
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem>
            <FormLabel>Notes</FormLabel>
            <FormControl><Textarea {...field} data-testid="input-notes" /></FormControl>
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

export default function Clients() {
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

  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.contactName || "").toLowerCase().includes(search.toLowerCase())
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
              <Card key={client.id} className="hover-elevate" data-testid={`card-client-${client.id}`}>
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
                        <CardTitle className="text-base font-semibold truncate" data-testid={`text-client-name-${client.id}`}>
                          {client.name}
                        </CardTitle>
                        <Badge variant="secondary" className={`mt-1 text-xs ${getStatusColor(client.contractStatus || "prospect")}`}>
                          {client.contractStatus}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {client.contactName && (
                    <div className="bg-muted/50 rounded-lg p-3 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        <User className="w-3 h-3" />
                        Primary Contact
                      </div>
                      <p className="text-sm font-medium" data-testid={`text-contact-name-${client.id}`}>
                        {client.contactName}
                      </p>
                      {client.contactTitle && (
                        <p className="text-xs text-muted-foreground" data-testid={`text-contact-title-${client.id}`}>
                          {client.contactTitle}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {client.contactEmail && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <a href={`mailto:${client.contactEmail}`} className="truncate hover:underline transition-colors" data-testid={`text-email-${client.id}`}>
                          {client.contactEmail}
                        </a>
                      </div>
                    )}
                    {client.contactPhone && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <a href={`tel:${client.contactPhone}`} className="hover:underline transition-colors" data-testid={`text-phone-${client.id}`}>
                          {client.contactPhone}
                        </a>
                      </div>
                    )}
                    {client.address && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate" data-testid={`text-address-${client.id}`}>{client.address}</span>
                      </div>
                    )}
                    {client.website && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <a href={client.website.startsWith("http") ? client.website : `https://${client.website}`} target="_blank" rel="noopener noreferrer" className="truncate hover:underline transition-colors" data-testid={`text-website-${client.id}`}>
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

                  <div className="flex items-center gap-2 pt-1">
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
