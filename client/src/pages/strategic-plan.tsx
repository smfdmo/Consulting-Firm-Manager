import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { formatCurrency } from "@/lib/formatters";
import {
  ArrowLeft, Plus, Trash2, GripVertical, Target, Eye,
  Lightbulb, Edit2, Check, X, ChevronDown, ChevronRight,
} from "lucide-react";
import type {
  StrategicPlan, SwotItem, StakeholderInput, MissionVisionValue,
  Goal, Objective, ImplementationItem, PerformanceMetric, PlanSection, Project,
} from "@shared/schema";

function SwotTab({ planId }: { planId: number }) {
  const { toast } = useToast();
  const [addType, setAddType] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");

  const { data: items = [] } = useQuery<SwotItem[]>({
    queryKey: ["/api/strategic-plans", planId, "swot"],
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/strategic-plans/${planId}/swot`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "swot"] });
      setAddType(null);
      setContent("");
      setCategory("");
      toast({ title: "SWOT item added" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest("PATCH", `/api/swot/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "swot"] });
      setEditId(null);
      toast({ title: "SWOT item updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/swot/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "swot"] });
      toast({ title: "SWOT item deleted" });
    },
  });

  const quadrants = [
    { type: "strength", label: "Strengths", color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20" },
    { type: "weakness", label: "Weaknesses", color: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20" },
    { type: "opportunity", label: "Opportunities", color: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20" },
    { type: "threat", label: "Threats", color: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20" },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {quadrants.map(q => {
        const qItems = items.filter(i => i.type === q.type);
        return (
          <Card key={q.type} data-testid={`card-swot-${q.type}`}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Badge variant="secondary" className={q.color}>{q.label}</Badge>
                  <span className="text-xs text-muted-foreground">({qItems.length})</span>
                </CardTitle>
                <Button variant="ghost" size="icon" onClick={() => { setAddType(q.type); setContent(""); setCategory(""); }} data-testid={`button-add-swot-${q.type}`}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {addType === q.type && (
                <div className="space-y-2 border rounded-md p-3 bg-muted/30">
                  <Input
                    placeholder="Content..."
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    data-testid={`input-swot-content-${q.type}`}
                  />
                  <Input
                    placeholder="Category (optional)"
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    data-testid={`input-swot-category-${q.type}`}
                  />
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setAddType(null)}>Cancel</Button>
                    <Button
                      size="sm"
                      disabled={!content.trim() || createMutation.isPending}
                      onClick={() => createMutation.mutate({ type: q.type, content, category: category || null })}
                      data-testid={`button-save-swot-${q.type}`}
                    >
                      Add
                    </Button>
                  </div>
                </div>
              )}
              {qItems.length === 0 && addType !== q.type && (
                <p className="text-xs text-muted-foreground text-center py-3">No items yet</p>
              )}
              {qItems.map(item => (
                <div key={item.id} className="flex items-start gap-2 py-1.5 px-2 rounded-md group" data-testid={`swot-item-${item.id}`}>
                  {editId === item.id ? (
                    <div className="flex-1 space-y-2">
                      <Input value={editContent} onChange={e => setEditContent(e.target.value)} data-testid={`input-edit-swot-${item.id}`} />
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setEditId(null)}><X className="w-3 h-3" /></Button>
                        <Button size="icon" onClick={() => updateMutation.mutate({ id: item.id, data: { content: editContent } })} data-testid={`button-confirm-edit-swot-${item.id}`}><Check className="w-3 h-3" /></Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm">{item.content}</p>
                        {item.category && <p className="text-xs text-muted-foreground">{item.category}</p>}
                      </div>
                      <div className="flex items-center gap-1 invisible group-hover:visible shrink-0">
                        <Button variant="ghost" size="icon" onClick={() => { setEditId(item.id); setEditContent(item.content); }} data-testid={`button-edit-swot-${item.id}`}>
                          <Edit2 className="w-3 h-3" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-swot-${item.id}`}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function StakeholdersTab({ planId }: { planId: number }) {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<StakeholderInput | null>(null);
  const [form, setForm] = useState({ name: "", role: "", category: "", inputText: "", priority: "medium" });

  const { data: items = [] } = useQuery<StakeholderInput[]>({
    queryKey: ["/api/strategic-plans", planId, "stakeholders"],
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/strategic-plans/${planId}/stakeholders`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "stakeholders"] });
      setDialogOpen(false);
      resetForm();
      toast({ title: "Stakeholder input added" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest("PATCH", `/api/stakeholders/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "stakeholders"] });
      setDialogOpen(false);
      setEditItem(null);
      resetForm();
      toast({ title: "Stakeholder input updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/stakeholders/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "stakeholders"] });
      toast({ title: "Stakeholder input deleted" });
    },
  });

  function resetForm() {
    setForm({ name: "", role: "", category: "", inputText: "", priority: "medium" });
  }

  function openEdit(item: StakeholderInput) {
    setEditItem(item);
    setForm({ name: item.name, role: item.role || "", category: item.category || "", inputText: item.inputText || "", priority: item.priority || "medium" });
    setDialogOpen(true);
  }

  function openAdd() {
    setEditItem(null);
    resetForm();
    setDialogOpen(true);
  }

  function handleSubmit() {
    const data = { name: form.name, role: form.role || null, category: form.category || null, inputText: form.inputText || null, priority: form.priority };
    if (editItem) {
      updateMutation.mutate({ id: editItem.id, data });
    } else {
      createMutation.mutate(data);
    }
  }

  const priorityColor = (p: string) => {
    if (p === "high") return "bg-red-500/10 text-red-700 dark:text-red-400";
    if (p === "low") return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
    return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-sm font-medium text-muted-foreground">Stakeholder Inputs ({items.length})</h3>
        <Button variant="outline" size="sm" onClick={openAdd} data-testid="button-add-stakeholder">
          <Plus className="w-3.5 h-3.5 mr-1" />Add Input
        </Button>
      </div>

      {items.length === 0 ? (
        <Card><CardContent className="py-8"><p className="text-sm text-muted-foreground text-center">No stakeholder inputs yet. Add one to get started.</p></CardContent></Card>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <Card key={item.id} data-testid={`stakeholder-item-${item.id}`}>
              <CardContent className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium" data-testid={`text-stakeholder-name-${item.id}`}>{item.name}</p>
                      {item.role && <span className="text-xs text-muted-foreground">({item.role})</span>}
                      <Badge variant="secondary" className={`text-xs ${priorityColor(item.priority || "medium")}`}>{item.priority}</Badge>
                      {item.category && <Badge variant="outline" className="text-xs">{item.category}</Badge>}
                    </div>
                    {item.inputText && <p className="text-sm text-muted-foreground mt-1">{item.inputText}</p>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(item)} data-testid={`button-edit-stakeholder-${item.id}`}><Edit2 className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-stakeholder-${item.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editItem ? "Edit" : "Add"} Stakeholder Input</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Name</label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Stakeholder name" data-testid="input-stakeholder-name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Role</label>
                <Input value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} placeholder="Role/Title" data-testid="input-stakeholder-role" />
              </div>
              <div>
                <label className="text-sm font-medium">Category</label>
                <Input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Category" data-testid="input-stakeholder-category" />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Priority</label>
              <Select value={form.priority} onValueChange={v => setForm({ ...form, priority: v })}>
                <SelectTrigger data-testid="select-stakeholder-priority"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Input</label>
              <Textarea value={form.inputText} onChange={e => setForm({ ...form, inputText: e.target.value })} placeholder="Stakeholder feedback or input..." data-testid="input-stakeholder-text" />
            </div>
            <Button className="w-full" disabled={!form.name.trim() || createMutation.isPending || updateMutation.isPending} onClick={handleSubmit} data-testid="button-save-stakeholder">
              {editItem ? "Update" : "Add"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MvvTab({ planId }: { planId: number }) {
  const { toast } = useToast();
  const [editId, setEditId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");
  const [addType, setAddType] = useState<string | null>(null);
  const [newContent, setNewContent] = useState("");

  const { data: items = [] } = useQuery<MissionVisionValue[]>({
    queryKey: ["/api/strategic-plans", planId, "mvv"],
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/strategic-plans/${planId}/mvv`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "mvv"] });
      setAddType(null);
      setNewContent("");
      toast({ title: "Item added" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest("PATCH", `/api/mvv/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "mvv"] });
      setEditId(null);
      toast({ title: "Item updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/mvv/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "mvv"] });
      toast({ title: "Item deleted" });
    },
  });

  const sections = [
    { type: "mission", label: "Mission Statement", icon: Target },
    { type: "vision", label: "Vision Statement", icon: Eye },
    { type: "values", label: "Core Values", icon: Lightbulb },
  ];

  return (
    <div className="space-y-4">
      {sections.map(s => {
        const sItems = items.filter(i => i.type === s.type);
        return (
          <Card key={s.type} data-testid={`card-mvv-${s.type}`}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <s.icon className="w-4 h-4" />
                  {s.label}
                </CardTitle>
                <Button variant="ghost" size="icon" onClick={() => { setAddType(s.type); setNewContent(""); }} data-testid={`button-add-mvv-${s.type}`}>
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              {addType === s.type && (
                <div className="space-y-2 border rounded-md p-3 bg-muted/30">
                  <Textarea value={newContent} onChange={e => setNewContent(e.target.value)} placeholder={`Enter ${s.label.toLowerCase()}...`} data-testid={`input-mvv-content-${s.type}`} />
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setAddType(null)}>Cancel</Button>
                    <Button size="sm" disabled={!newContent.trim() || createMutation.isPending} onClick={() => createMutation.mutate({ type: s.type, content: newContent })} data-testid={`button-save-mvv-${s.type}`}>Save</Button>
                  </div>
                </div>
              )}
              {sItems.length === 0 && addType !== s.type && (
                <p className="text-xs text-muted-foreground text-center py-3">Not defined yet</p>
              )}
              {sItems.map(item => (
                <div key={item.id} className="py-2 px-2 rounded-md group" data-testid={`mvv-item-${item.id}`}>
                  {editId === item.id ? (
                    <div className="space-y-2">
                      <Textarea value={editContent} onChange={e => setEditContent(e.target.value)} data-testid={`input-edit-mvv-${item.id}`} />
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setEditId(null)}>Cancel</Button>
                        <Button size="sm" onClick={() => updateMutation.mutate({ id: item.id, data: { content: editContent } })} data-testid={`button-confirm-edit-mvv-${item.id}`}>Save</Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm whitespace-pre-wrap flex-1">{item.content}</p>
                      <div className="flex items-center gap-1 invisible group-hover:visible shrink-0">
                        <Button variant="ghost" size="icon" onClick={() => { setEditId(item.id); setEditContent(item.content); }} data-testid={`button-edit-mvv-${item.id}`}><Edit2 className="w-3 h-3" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-mvv-${item.id}`}><Trash2 className="w-3 h-3" /></Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function ObjectivesSection({ goalId, planId }: { goalId: number; planId: number }) {
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ title: "", measures: "", target: "", timeline: "" });
  const [expandedObj, setExpandedObj] = useState<Set<number>>(new Set());

  const { data: objectives = [] } = useQuery<Objective[]>({
    queryKey: ["/api/goals", goalId, "objectives"],
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/goals/${goalId}/objectives`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals", goalId, "objectives"] });
      setAddOpen(false);
      setForm({ title: "", measures: "", target: "", timeline: "" });
      toast({ title: "Objective added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/objectives/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals", goalId, "objectives"] });
      toast({ title: "Objective deleted" });
    },
  });

  function toggleObj(id: number) {
    setExpandedObj(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  return (
    <div className="ml-4 border-l pl-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">Objectives</p>
        <Button variant="ghost" size="sm" onClick={() => setAddOpen(!addOpen)} data-testid={`button-add-objective-${goalId}`}>
          <Plus className="w-3 h-3 mr-1" />Add
        </Button>
      </div>

      {addOpen && (
        <div className="space-y-2 border rounded-md p-3 bg-muted/30">
          <Input placeholder="Objective title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} data-testid={`input-objective-title-${goalId}`} />
          <div className="grid grid-cols-3 gap-2">
            <Input placeholder="Measures" value={form.measures} onChange={e => setForm({ ...form, measures: e.target.value })} />
            <Input placeholder="Target" value={form.target} onChange={e => setForm({ ...form, target: e.target.value })} />
            <Input placeholder="Timeline" value={form.timeline} onChange={e => setForm({ ...form, timeline: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button size="sm" disabled={!form.title.trim() || createMutation.isPending} onClick={() => createMutation.mutate(form)} data-testid={`button-save-objective-${goalId}`}>Add</Button>
          </div>
        </div>
      )}

      {objectives.map(obj => (
        <div key={obj.id} className="space-y-1" data-testid={`objective-item-${obj.id}`}>
          <div className="flex items-center gap-2 py-1 group">
            <Button variant="ghost" size="icon" className="shrink-0" onClick={() => toggleObj(obj.id)}>
              {expandedObj.has(obj.id) ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </Button>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{obj.title}</p>
              <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                {obj.measures && <span>Measures: {obj.measures}</span>}
                {obj.target && <span>Target: {obj.target}</span>}
                {obj.timeline && <span>Timeline: {obj.timeline}</span>}
              </div>
            </div>
            <Button variant="ghost" size="icon" className="invisible group-hover:visible shrink-0" onClick={() => deleteMutation.mutate(obj.id)} data-testid={`button-delete-objective-${obj.id}`}>
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
          {expandedObj.has(obj.id) && <ImplementationSection objectiveId={obj.id} />}
        </div>
      ))}
    </div>
  );
}

function ImplementationSection({ objectiveId }: { objectiveId: number }) {
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ action: "", timeline: "", responsibleParty: "", costEstimate: "", status: "not_started" });

  const { data: items = [] } = useQuery<ImplementationItem[]>({
    queryKey: ["/api/objectives", objectiveId, "implementation"],
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/objectives/${objectiveId}/implementation`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/objectives", objectiveId, "implementation"] });
      setAddOpen(false);
      setForm({ action: "", timeline: "", responsibleParty: "", costEstimate: "", status: "not_started" });
      toast({ title: "Implementation item added" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest("PATCH", `/api/implementation/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/objectives", objectiveId, "implementation"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/implementation/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/objectives", objectiveId, "implementation"] });
      toast({ title: "Implementation item deleted" });
    },
  });

  const statusOptions = [
    { value: "not_started", label: "Not Started" },
    { value: "in_progress", label: "In Progress" },
    { value: "completed", label: "Completed" },
    { value: "on_hold", label: "On Hold" },
  ];

  return (
    <div className="ml-4 border-l pl-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">Implementation Items</p>
        <Button variant="ghost" size="sm" onClick={() => setAddOpen(!addOpen)} data-testid={`button-add-impl-${objectiveId}`}>
          <Plus className="w-3 h-3 mr-1" />Add
        </Button>
      </div>

      {addOpen && (
        <div className="space-y-2 border rounded-md p-3 bg-muted/30">
          <Input placeholder="Action item" value={form.action} onChange={e => setForm({ ...form, action: e.target.value })} data-testid={`input-impl-action-${objectiveId}`} />
          <div className="grid grid-cols-3 gap-2">
            <Input placeholder="Timeline" value={form.timeline} onChange={e => setForm({ ...form, timeline: e.target.value })} />
            <Input placeholder="Responsible party" value={form.responsibleParty} onChange={e => setForm({ ...form, responsibleParty: e.target.value })} />
            <Input placeholder="Cost estimate" type="number" value={form.costEstimate} onChange={e => setForm({ ...form, costEstimate: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button size="sm" disabled={!form.action.trim() || createMutation.isPending} onClick={() => createMutation.mutate({ ...form, costEstimate: form.costEstimate || null })} data-testid={`button-save-impl-${objectiveId}`}>Add</Button>
          </div>
        </div>
      )}

      {items.length === 0 && !addOpen && (
        <p className="text-xs text-muted-foreground text-center py-2">No implementation items</p>
      )}

      {items.map(item => (
        <div key={item.id} className="flex items-center gap-2 py-1.5 px-2 rounded-md group" data-testid={`impl-item-${item.id}`}>
          <div className="flex-1 min-w-0">
            <p className="text-sm">{item.action}</p>
            <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
              {item.timeline && <span>{item.timeline}</span>}
              {item.responsibleParty && <span>{item.responsibleParty}</span>}
              {item.costEstimate && <span>{formatCurrency(item.costEstimate)}</span>}
            </div>
          </div>
          <Select value={item.status || "not_started"} onValueChange={v => updateMutation.mutate({ id: item.id, data: { status: v } })}>
            <SelectTrigger className="w-28 text-xs" data-testid={`select-impl-status-${item.id}`}><SelectValue /></SelectTrigger>
            <SelectContent>
              {statusOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="ghost" size="icon" className="invisible group-hover:visible shrink-0" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-impl-${item.id}`}>
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      ))}
    </div>
  );
}

function GoalsTab({ planId }: { planId: number }) {
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", timeframe: "", responsibleParty: "" });
  const [expandedGoals, setExpandedGoals] = useState<Set<number>>(new Set());

  const { data: goals = [] } = useQuery<Goal[]>({
    queryKey: ["/api/strategic-plans", planId, "goals"],
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/strategic-plans/${planId}/goals`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "goals"] });
      setAddOpen(false);
      setForm({ title: "", description: "", timeframe: "", responsibleParty: "" });
      toast({ title: "Goal added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/goals/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "goals"] });
      toast({ title: "Goal deleted" });
    },
  });

  function toggleGoal(id: number) {
    setExpandedGoals(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-sm font-medium text-muted-foreground">Goals & Objectives ({goals.length})</h3>
        <Button variant="outline" size="sm" onClick={() => setAddOpen(!addOpen)} data-testid="button-add-goal">
          <Plus className="w-3.5 h-3.5 mr-1" />Add Goal
        </Button>
      </div>

      {addOpen && (
        <Card>
          <CardContent className="py-3 space-y-2">
            <Input placeholder="Goal title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} data-testid="input-goal-title" />
            <Textarea placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} data-testid="input-goal-description" />
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder="Timeframe" value={form.timeframe} onChange={e => setForm({ ...form, timeframe: e.target.value })} data-testid="input-goal-timeframe" />
              <Input placeholder="Responsible party" value={form.responsibleParty} onChange={e => setForm({ ...form, responsibleParty: e.target.value })} data-testid="input-goal-responsible" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button size="sm" disabled={!form.title.trim() || createMutation.isPending} onClick={() => createMutation.mutate(form)} data-testid="button-save-goal">Add Goal</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {goals.length === 0 && !addOpen && (
        <Card><CardContent className="py-8"><p className="text-sm text-muted-foreground text-center">No goals defined yet. Add one to start building your strategy.</p></CardContent></Card>
      )}

      {goals.map(goal => (
        <Card key={goal.id} data-testid={`goal-item-${goal.id}`}>
          <CardContent className="py-3 space-y-2">
            <div className="flex items-center gap-2 group">
              <Button variant="ghost" size="icon" className="shrink-0" onClick={() => toggleGoal(goal.id)} data-testid={`button-toggle-goal-${goal.id}`}>
                {expandedGoals.has(goal.id) ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </Button>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium" data-testid={`text-goal-title-${goal.id}`}>{goal.title}</p>
                {goal.description && <p className="text-xs text-muted-foreground">{goal.description}</p>}
                <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                  {goal.timeframe && <span>Timeframe: {goal.timeframe}</span>}
                  {goal.responsibleParty && <span>Responsible: {goal.responsibleParty}</span>}
                </div>
              </div>
              <Button variant="ghost" size="icon" className="invisible group-hover:visible shrink-0" onClick={() => deleteMutation.mutate(goal.id)} data-testid={`button-delete-goal-${goal.id}`}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
            {expandedGoals.has(goal.id) && <ObjectivesSection goalId={goal.id} planId={planId} />}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function MetricsTab({ planId }: { planId: number }) {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<PerformanceMetric | null>(null);
  const [form, setForm] = useState({ name: "", target: "", current: "", unit: "", category: "" });

  const { data: items = [] } = useQuery<PerformanceMetric[]>({
    queryKey: ["/api/strategic-plans", planId, "metrics"],
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/strategic-plans/${planId}/metrics`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "metrics"] });
      setDialogOpen(false);
      resetForm();
      toast({ title: "Metric added" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest("PATCH", `/api/metrics/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "metrics"] });
      setDialogOpen(false);
      setEditItem(null);
      resetForm();
      toast({ title: "Metric updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/metrics/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "metrics"] });
      toast({ title: "Metric deleted" });
    },
  });

  function resetForm() { setForm({ name: "", target: "", current: "", unit: "", category: "" }); }

  function openEdit(item: PerformanceMetric) {
    setEditItem(item);
    setForm({ name: item.name, target: item.target || "", current: item.current || "", unit: item.unit || "", category: item.category || "" });
    setDialogOpen(true);
  }

  function openAdd() { setEditItem(null); resetForm(); setDialogOpen(true); }

  function handleSubmit() {
    const data = { name: form.name, target: form.target || null, current: form.current || null, unit: form.unit || null, category: form.category || null };
    if (editItem) { updateMutation.mutate({ id: editItem.id, data }); }
    else { createMutation.mutate(data); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-sm font-medium text-muted-foreground">Performance Metrics ({items.length})</h3>
        <Button variant="outline" size="sm" onClick={openAdd} data-testid="button-add-metric">
          <Plus className="w-3.5 h-3.5 mr-1" />Add Metric
        </Button>
      </div>

      {items.length === 0 ? (
        <Card><CardContent className="py-8"><p className="text-sm text-muted-foreground text-center">No metrics defined yet.</p></CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map(item => {
            const targetNum = parseFloat(item.target || "0");
            const currentNum = parseFloat(item.current || "0");
            const pct = targetNum > 0 ? Math.min(100, (currentNum / targetNum) * 100) : 0;
            return (
              <Card key={item.id} data-testid={`metric-item-${item.id}`}>
                <CardContent className="py-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium" data-testid={`text-metric-name-${item.id}`}>{item.name}</p>
                      {item.category && <Badge variant="outline" className="text-xs mt-1">{item.category}</Badge>}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(item)} data-testid={`button-edit-metric-${item.id}`}><Edit2 className="w-3 h-3" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-metric-${item.id}`}><Trash2 className="w-3 h-3" /></Button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Current: {item.current || "0"}{item.unit ? ` ${item.unit}` : ""}</span>
                      <span className="text-muted-foreground">Target: {item.target || "0"}{item.unit ? ` ${item.unit}` : ""}</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div className="bg-primary rounded-full h-2 transition-all" style={{ width: `${pct}%` }} data-testid={`progress-metric-${item.id}`} />
                    </div>
                    <p className="text-xs text-muted-foreground text-right">{pct.toFixed(0)}%</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editItem ? "Edit" : "Add"} Metric</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Name</label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="KPI name" data-testid="input-metric-name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Target</label>
                <Input value={form.target} onChange={e => setForm({ ...form, target: e.target.value })} placeholder="Target value" data-testid="input-metric-target" />
              </div>
              <div>
                <label className="text-sm font-medium">Current</label>
                <Input value={form.current} onChange={e => setForm({ ...form, current: e.target.value })} placeholder="Current value" data-testid="input-metric-current" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Unit</label>
                <Input value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} placeholder="e.g. %, $, hrs" data-testid="input-metric-unit" />
              </div>
              <div>
                <label className="text-sm font-medium">Category</label>
                <Input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Category" data-testid="input-metric-category" />
              </div>
            </div>
            <Button className="w-full" disabled={!form.name.trim() || createMutation.isPending || updateMutation.isPending} onClick={handleSubmit} data-testid="button-save-metric">
              {editItem ? "Update" : "Add"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SectionsTab({ planId }: { planId: number }) {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<PlanSection | null>(null);
  const [form, setForm] = useState({ title: "", sectionType: "", content: "", sortOrder: "0" });

  const { data: items = [] } = useQuery<PlanSection[]>({
    queryKey: ["/api/strategic-plans", planId, "sections"],
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", `/api/strategic-plans/${planId}/sections`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "sections"] });
      setDialogOpen(false);
      resetForm();
      toast({ title: "Section added" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest("PATCH", `/api/plan-sections/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "sections"] });
      setDialogOpen(false);
      setEditItem(null);
      resetForm();
      toast({ title: "Section updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/plan-sections/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/strategic-plans", planId, "sections"] });
      toast({ title: "Section deleted" });
    },
  });

  function resetForm() { setForm({ title: "", sectionType: "", content: "", sortOrder: "0" }); }

  function openEdit(item: PlanSection) {
    setEditItem(item);
    setForm({ title: item.title, sectionType: item.sectionType || "", content: item.content || "", sortOrder: String(item.sortOrder || 0) });
    setDialogOpen(true);
  }

  function openAdd() { setEditItem(null); resetForm(); setDialogOpen(true); }

  function handleSubmit() {
    const data = { title: form.title, sectionType: form.sectionType || null, content: form.content || null, sortOrder: parseInt(form.sortOrder) || 0 };
    if (editItem) { updateMutation.mutate({ id: editItem.id, data }); }
    else { createMutation.mutate(data); }
  }

  const sorted = [...items].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-sm font-medium text-muted-foreground">Plan Sections ({items.length})</h3>
        <Button variant="outline" size="sm" onClick={openAdd} data-testid="button-add-section">
          <Plus className="w-3.5 h-3.5 mr-1" />Add Section
        </Button>
      </div>

      {sorted.length === 0 ? (
        <Card><CardContent className="py-8"><p className="text-sm text-muted-foreground text-center">No sections yet. Add narrative sections for your strategic plan document.</p></CardContent></Card>
      ) : (
        <div className="space-y-3">
          {sorted.map((item, idx) => (
            <Card key={item.id} data-testid={`section-item-${item.id}`}>
              <CardContent className="py-3">
                <div className="flex items-start gap-3">
                  <div className="flex items-center gap-1 text-muted-foreground shrink-0 pt-0.5">
                    <GripVertical className="w-4 h-4" />
                    <span className="text-xs font-mono w-6 text-center">{item.sortOrder}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium" data-testid={`text-section-title-${item.id}`}>{item.title}</p>
                      {item.sectionType && <Badge variant="outline" className="text-xs">{item.sectionType}</Badge>}
                    </div>
                    {item.content && <p className="text-sm text-muted-foreground mt-1 line-clamp-3 whitespace-pre-wrap">{item.content}</p>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(item)} data-testid={`button-edit-section-${item.id}`}><Edit2 className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} data-testid={`button-delete-section-${item.id}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editItem ? "Edit" : "Add"} Section</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Title</label>
              <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Section title" data-testid="input-section-title" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Section Type</label>
                <Input value={form.sectionType} onChange={e => setForm({ ...form, sectionType: e.target.value })} placeholder="e.g. executive_summary" data-testid="input-section-type" />
              </div>
              <div>
                <label className="text-sm font-medium">Sort Order</label>
                <Input type="number" value={form.sortOrder} onChange={e => setForm({ ...form, sortOrder: e.target.value })} data-testid="input-section-order" />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Content</label>
              <Textarea value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} placeholder="Section content..." className="min-h-[200px]" data-testid="input-section-content" />
            </div>
            <Button className="w-full" disabled={!form.title.trim() || createMutation.isPending || updateMutation.isPending} onClick={handleSubmit} data-testid="button-save-section">
              {editItem ? "Update" : "Add"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function StrategicPlanPage() {
  const [, params] = useRoute("/strategic-plan/:projectId");
  const projectId = Number(params?.projectId);
  const { toast } = useToast();

  const { data: project, isLoading: projectLoading } = useQuery<Project>({
    queryKey: ["/api/projects", projectId],
    queryFn: async () => {
      const res = await fetch(`/api/projects/${projectId}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!projectId,
  });

  const { data: plan, isLoading: planLoading } = useQuery<StrategicPlan | null>({
    queryKey: ["/api/projects", projectId, "strategic-plan"],
    enabled: !!projectId,
  });

  const createPlanMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/projects/${projectId}/strategic-plan`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "strategic-plan"] });
      toast({ title: "Strategic plan created" });
    },
  });

  const updatePlanMutation = useMutation({
    mutationFn: (data: any) => apiRequest("PATCH", `/api/strategic-plans/${plan?.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectId, "strategic-plan"] });
      toast({ title: "Plan updated" });
    },
  });

  if (projectLoading || planLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-6">
        <Link href="/projects" className="text-sm text-primary hover:underline flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" />Back to Projects
        </Link>
        <p className="mt-4 text-muted-foreground">Project not found.</p>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="p-6 space-y-6">
        <Link href={`/projects/${projectId}`} className="text-sm text-primary hover:underline flex items-center gap-1" data-testid="link-back-project">
          <ArrowLeft className="w-4 h-4" />Back to {project.name}
        </Link>
        <Card>
          <CardContent className="py-12 text-center space-y-4">
            <Target className="w-12 h-12 mx-auto text-muted-foreground" />
            <h2 className="text-lg font-semibold">No Strategic Plan Yet</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">Create a strategic plan for this project to start defining SWOT analysis, goals, objectives, and performance metrics.</p>
            <Button onClick={() => createPlanMutation.mutate()} disabled={createPlanMutation.isPending} data-testid="button-create-plan">
              <Plus className="w-4 h-4 mr-2" />Create Strategic Plan
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 overflow-auto h-full">
      <div>
        <Link href={`/projects/${projectId}`} className="text-sm text-primary hover:underline flex items-center gap-1 mb-3" data-testid="link-back-project">
          <ArrowLeft className="w-4 h-4" />Back to {project.name}
        </Link>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-semibold tracking-tight" data-testid="text-plan-title">{plan.title || "Strategic Plan"}</h1>
          <Badge variant="secondary" className={plan.status === "active" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400"}>
            {plan.status}
          </Badge>
          <Select value={plan.status || "draft"} onValueChange={v => updatePlanMutation.mutate({ status: v })}>
            <SelectTrigger className="w-32" data-testid="select-plan-status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-sm text-muted-foreground mt-1">Version {plan.version} · {project.name}</p>
      </div>

      <Tabs defaultValue="swot" className="w-full">
        <TabsList className="flex-wrap">
          <TabsTrigger value="swot" data-testid="tab-swot">SWOT</TabsTrigger>
          <TabsTrigger value="stakeholders" data-testid="tab-stakeholders">Stakeholders</TabsTrigger>
          <TabsTrigger value="mvv" data-testid="tab-mvv">Mission/Vision/Values</TabsTrigger>
          <TabsTrigger value="goals" data-testid="tab-goals">Goals & Objectives</TabsTrigger>
          <TabsTrigger value="metrics" data-testid="tab-metrics">Metrics</TabsTrigger>
          <TabsTrigger value="sections" data-testid="tab-sections">Sections</TabsTrigger>
        </TabsList>

        <TabsContent value="swot" className="mt-4">
          <SwotTab planId={plan.id} />
        </TabsContent>

        <TabsContent value="stakeholders" className="mt-4">
          <StakeholdersTab planId={plan.id} />
        </TabsContent>

        <TabsContent value="mvv" className="mt-4">
          <MvvTab planId={plan.id} />
        </TabsContent>

        <TabsContent value="goals" className="mt-4">
          <GoalsTab planId={plan.id} />
        </TabsContent>

        <TabsContent value="metrics" className="mt-4">
          <MetricsTab planId={plan.id} />
        </TabsContent>

        <TabsContent value="sections" className="mt-4">
          <SectionsTab planId={plan.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
