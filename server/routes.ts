import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import { storage } from "./storage";
import { db } from "./db";
import { uploads } from "@shared/schema";
import { eq } from "drizzle-orm";
import {
  insertProjectSchema, insertProjectAssignmentSchema, insertAssociateInvoiceSchema, insertProjectUpdateSchema,
} from "@shared/schema";
import { requireAuth } from "./auth";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = /\.(jpg|jpeg|png|gif|webp|svg)$/i;
    if (allowed.test(path.extname(file.originalname))) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.use("/api", (req, res, next) => {
    if (req.path.startsWith("/auth/") || req.path.startsWith("/portal/") || req.path.startsWith("/uploads/")) {
      return next();
    }
    requireAuth(req, res, next);
  });

  app.post("/api/upload", upload.single("file"), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    const id = randomUUID();
    const base64Data = req.file.buffer.toString("base64");
    await db.insert(uploads).values({
      id,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
      data: base64Data,
    });
    const url = `/api/uploads/${id}`;
    res.json({ url });
  });

  app.get("/api/uploads/:id", async (req, res) => {
    const [file] = await db.select().from(uploads).where(eq(uploads.id, req.params.id));
    if (!file) return res.status(404).json({ message: "Not found" });
    const buffer = Buffer.from(file.data, "base64");
    res.set("Content-Type", file.mimeType);
    res.set("Cache-Control", "public, max-age=31536000");
    res.send(buffer);
  });

  // Dashboard
  app.get("/api/dashboard", async (_req, res) => {
    const stats = await storage.getDashboardStats();
    res.json(stats);
  });

  // Today Panel
  app.get("/api/today", async (_req, res) => {
    const data = await storage.getTodayPanel();
    res.json(data);
  });

  // Client Portal
  app.get("/api/portal/preview/:clientId", requireAuth, async (req, res) => {
    const user = req.user as any;
    if (user.role !== "admin") return res.status(403).json({ message: "Admin access required" });
    const data = await storage.getPortalData(Number(req.params.clientId));
    if (!data) return res.status(404).json({ message: "Client not found" });
    res.json(data);
  });

  app.get("/api/portal/:token", async (req, res) => {
    const client = await storage.getClientByPortalToken(req.params.token);
    if (!client) return res.status(404).json({ message: "Invalid portal link" });
    const data = await storage.getPortalData(client.id);
    res.json(data);
  });

  app.post("/api/clients/:id/generate-portal-token", async (req, res) => {
    const crypto = await import("crypto");
    const token = crypto.randomBytes(24).toString("hex");
    const client = await storage.updateClient(Number(req.params.id), { portalToken: token });
    if (!client) return res.status(404).json({ message: "Client not found" });
    res.json({ token: client.portalToken });
  });

  app.delete("/api/clients/:id/portal-token", async (req, res) => {
    await storage.updateClient(Number(req.params.id), { portalToken: null });
    res.status(204).send();
  });

  // Clients
  app.get("/api/clients", async (_req, res) => {
    const data = await storage.getClients();
    res.json(data);
  });

  app.get("/api/clients/:id", async (req, res) => {
    const client = await storage.getClient(Number(req.params.id));
    if (!client) return res.status(404).json({ message: "Client not found" });
    res.json(client);
  });

  app.post("/api/clients", async (req, res) => {
    const client = await storage.createClient(req.body);
    res.status(201).json(client);
  });

  app.patch("/api/clients/:id", async (req, res) => {
    const client = await storage.updateClient(Number(req.params.id), req.body);
    if (!client) return res.status(404).json({ message: "Client not found" });
    res.json(client);
  });

  app.delete("/api/clients/:id", async (req, res) => {
    await storage.deleteClient(Number(req.params.id));
    res.status(204).send();
  });

  // Contacts
  app.get("/api/clients/:clientId/contacts", async (req, res) => {
    const data = await storage.getContactsByClient(Number(req.params.clientId));
    res.json(data);
  });

  app.post("/api/clients/:clientId/contacts", async (req, res) => {
    const contact = await storage.createContact({ ...req.body, clientId: Number(req.params.clientId) });
    res.status(201).json(contact);
  });

  app.patch("/api/contacts/:id", async (req, res) => {
    const contact = await storage.updateContact(Number(req.params.id), req.body);
    if (!contact) return res.status(404).json({ message: "Contact not found" });
    res.json(contact);
  });

  app.delete("/api/contacts/:id", async (req, res) => {
    await storage.deleteContact(Number(req.params.id));
    res.status(204).send();
  });

  // Associates
  app.get("/api/associates", async (_req, res) => {
    const data = await storage.getAssociates();
    res.json(data);
  });

  app.get("/api/associates/:id", async (req, res) => {
    const assoc = await storage.getAssociate(Number(req.params.id));
    if (!assoc) return res.status(404).json({ message: "Associate not found" });
    res.json(assoc);
  });

  app.post("/api/associates", async (req, res) => {
    const assoc = await storage.createAssociate(req.body);
    res.status(201).json(assoc);
  });

  app.patch("/api/associates/:id", async (req, res) => {
    const assoc = await storage.updateAssociate(Number(req.params.id), req.body);
    if (!assoc) return res.status(404).json({ message: "Associate not found" });
    res.json(assoc);
  });

  app.delete("/api/associates/:id", async (req, res) => {
    await storage.deleteAssociate(Number(req.params.id));
    res.status(204).send();
  });

  // Project Assignments
  app.get("/api/associates/:associateId/assignments", async (req, res) => {
    const data = await storage.getAssignmentsByAssociate(Number(req.params.associateId));
    res.json(data);
  });

  app.get("/api/projects/:projectId/assignments", async (req, res) => {
    const data = await storage.getProjectAssignments(Number(req.params.projectId));
    res.json(data);
  });

  app.post("/api/projects/:projectId/assignments", async (req, res) => {
    const parsed = insertProjectAssignmentSchema.safeParse({
      ...req.body,
      projectId: Number(req.params.projectId),
    });
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
    const assignment = await storage.createProjectAssignment(parsed.data);
    res.status(201).json(assignment);
  });

  app.delete("/api/project-assignments/:id", async (req, res) => {
    await storage.deleteProjectAssignment(Number(req.params.id));
    res.status(204).send();
  });

  // Project Updates
  app.get("/api/projects/:projectId/updates", async (req, res) => {
    const data = await storage.getProjectUpdates(Number(req.params.projectId));
    res.json(data);
  });

  app.post("/api/projects/:projectId/updates", async (req, res) => {
    const parsed = insertProjectUpdateSchema.safeParse({
      ...req.body,
      projectId: Number(req.params.projectId),
    });
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
    const update = await storage.createProjectUpdate(parsed.data);
    res.status(201).json(update);
  });

  app.delete("/api/project-updates/:id", async (req, res) => {
    await storage.deleteProjectUpdate(Number(req.params.id));
    res.status(204).send();
  });

  // Associate Invoices
  app.get("/api/associate-invoices", async (_req, res) => {
    const data = await storage.getAssociateInvoices();
    res.json(data);
  });

  app.get("/api/associates/:associateId/invoices", async (req, res) => {
    const data = await storage.getAssociateInvoicesByAssociate(Number(req.params.associateId));
    res.json(data);
  });

  app.post("/api/associate-invoices", async (req, res) => {
    const parsed = insertAssociateInvoiceSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
    const inv = await storage.createAssociateInvoice(parsed.data);
    res.status(201).json(inv);
  });

  app.patch("/api/associate-invoices/:id", async (req, res) => {
    const parsed = insertAssociateInvoiceSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
    const inv = await storage.updateAssociateInvoice(Number(req.params.id), parsed.data);
    if (!inv) return res.status(404).json({ message: "Invoice not found" });
    res.json(inv);
  });

  app.delete("/api/associate-invoices/:id", async (req, res) => {
    await storage.deleteAssociateInvoice(Number(req.params.id));
    res.status(204).send();
  });

  // Projects
  app.get("/api/projects", async (req, res) => {
    const data = await storage.getProjects();
    const clientId = req.query.clientId ? Number(req.query.clientId) : null;
    if (clientId) {
      res.json(data.filter(p => p.clientId === clientId));
    } else {
      res.json(data);
    }
  });

  app.get("/api/projects/client/:clientId", async (req, res) => {
    const data = await storage.getProjects();
    res.json(data.filter(p => p.clientId === Number(req.params.clientId)));
  });

  app.get("/api/projects/:id", async (req, res) => {
    const project = await storage.getProject(Number(req.params.id));
    if (!project) return res.status(404).json({ message: "Project not found" });
    res.json(project);
  });

  app.post("/api/projects", async (req, res) => {
    const parsed = insertProjectSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
    const project = await storage.createProject(parsed.data);
    res.status(201).json(project);
  });

  app.patch("/api/projects/:id", async (req, res) => {
    const parsed = insertProjectSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
    const project = await storage.updateProject(Number(req.params.id), parsed.data);
    if (!project) return res.status(404).json({ message: "Project not found" });
    res.json(project);
  });

  app.delete("/api/projects/:id", async (req, res) => {
    await storage.deleteProject(Number(req.params.id));
    res.status(204).send();
  });

  // Tasks
  app.get("/api/tasks", async (req, res) => {
    if (req.query.projectId) {
      const data = await storage.getTasksByProject(Number(req.query.projectId));
      return res.json(data);
    }
    const data = await storage.getTasks();
    res.json(data);
  });

  app.get("/api/tasks/project/:projectId", async (req, res) => {
    const data = await storage.getTasksByProject(Number(req.params.projectId));
    res.json(data);
  });

  app.post("/api/tasks", async (req, res) => {
    const task = await storage.createTask(req.body);
    res.status(201).json(task);
  });

  app.post("/api/tasks/bulk", async (req, res) => {
    const { projectId, tasks: taskList } = req.body;
    if (!projectId || !Array.isArray(taskList) || taskList.length === 0) {
      return res.status(400).json({ message: "projectId and tasks array required" });
    }
    const created = [];
    for (const item of taskList) {
      const title = typeof item === "string" ? item : item.title;
      if (!title || !title.trim()) continue;
      const task = await storage.createTask({
        projectId,
        title: title.trim(),
        description: typeof item === "object" ? item.description || null : null,
        priority: typeof item === "object" ? item.priority || "medium" : "medium",
        assignedEntity: typeof item === "object" ? item.assignedEntity || "SPS" : "SPS",
        dueDate: typeof item === "object" ? item.dueDate || null : null,
      });
      created.push(task);
    }
    res.status(201).json({ count: created.length, tasks: created });
  });

  app.patch("/api/tasks/:id", async (req, res) => {
    const task = await storage.updateTask(Number(req.params.id), req.body);
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json(task);
  });

  app.delete("/api/tasks/:id", async (req, res) => {
    await storage.deleteTask(Number(req.params.id));
    res.status(204).send();
  });

  // Time Entries
  app.get("/api/associates/:associateId/time-entries", async (req, res) => {
    const data = await storage.getTimeEntriesByAssociate(Number(req.params.associateId));
    res.json(data);
  });

  app.get("/api/time-entries", async (_req, res) => {
    const data = await storage.getTimeEntries();
    res.json(data);
  });

  app.post("/api/time-entries", async (req, res) => {
    const entry = await storage.createTimeEntry(req.body);
    res.status(201).json(entry);
  });

  app.patch("/api/time-entries/:id", async (req, res) => {
    const entry = await storage.updateTimeEntry(Number(req.params.id), req.body);
    if (!entry) return res.status(404).json({ message: "Time entry not found" });
    res.json(entry);
  });

  app.delete("/api/time-entries/:id", async (req, res) => {
    await storage.deleteTimeEntry(Number(req.params.id));
    res.status(204).send();
  });

  // Expenses
  app.get("/api/expenses", async (_req, res) => {
    const data = await storage.getExpenses();
    res.json(data);
  });

  app.post("/api/expenses", async (req, res) => {
    const expense = await storage.createExpense(req.body);
    res.status(201).json(expense);
  });

  app.patch("/api/expenses/:id", async (req, res) => {
    const expense = await storage.updateExpense(Number(req.params.id), req.body);
    if (!expense) return res.status(404).json({ message: "Expense not found" });
    res.json(expense);
  });

  app.delete("/api/expenses/:id", async (req, res) => {
    await storage.deleteExpense(Number(req.params.id));
    res.status(204).send();
  });

  // Invoices
  app.get("/api/invoices", async (_req, res) => {
    const data = await storage.getInvoices();
    res.json(data);
  });

  app.get("/api/invoices/client/:clientId", async (req, res) => {
    const data = await storage.getInvoicesByClient(Number(req.params.clientId));
    res.json(data);
  });

  app.get("/api/invoices/project/:projectId", async (req, res) => {
    const data = await storage.getInvoicesByProject(Number(req.params.projectId));
    res.json(data);
  });

  app.get("/api/invoices/:id", async (req, res) => {
    const invoice = await storage.getInvoice(Number(req.params.id));
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    const lineItems = await storage.getInvoiceLineItems(invoice.id);
    const pmts = await storage.getPaymentsByInvoice(invoice.id);
    res.json({ ...invoice, lineItems, payments: pmts });
  });

  app.post("/api/invoices", async (req, res) => {
    const { lineItems, ...invoiceData } = req.body;
    const invoice = await storage.createInvoice(invoiceData);
    if (lineItems && Array.isArray(lineItems)) {
      for (const item of lineItems) {
        await storage.createInvoiceLineItem({ ...item, invoiceId: invoice.id });
      }
    }
    res.status(201).json(invoice);
  });

  app.patch("/api/invoices/:id", async (req, res) => {
    const { lineItems, ...invoiceData } = req.body;
    const invoice = await storage.updateInvoice(Number(req.params.id), invoiceData);
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    if (lineItems && Array.isArray(lineItems)) {
      await storage.deleteInvoiceLineItems(invoice.id);
      for (const item of lineItems) {
        await storage.createInvoiceLineItem({ ...item, invoiceId: invoice.id });
      }
    }
    res.json(invoice);
  });

  app.get("/api/invoices/:id/snapshots", async (req, res) => {
    const data = await storage.getProgressSnapshots(Number(req.params.id));
    res.json(data);
  });

  app.delete("/api/invoices/:id", async (req, res) => {
    const invoice = await storage.getInvoice(Number(req.params.id));
    if (invoice) {
      await storage.deleteProgressSnapshotsByInvoice(invoice.id);
      await storage.deleteInvoiceLineItems(invoice.id);
    }
    await storage.deleteInvoice(Number(req.params.id));
    res.status(204).send();
  });

  app.post("/api/progress-invoices", async (req, res) => {
    try {
      const { clientId, projectId, date, dueDate, notes, taskUpdates } = req.body;

      if (!clientId || !projectId || !date || !taskUpdates || !Array.isArray(taskUpdates)) {
        return res.status(400).json({ message: "Missing required fields" });
      }

      const project = await storage.getProject(projectId);
      if (!project) return res.status(404).json({ message: "Project not found" });

      const projectTasks = await storage.getTasksByProject(projectId);
      const existingInvoices = await storage.getInvoicesByProject(projectId);

      const allInvoices = await storage.getInvoices();
      const maxNum = allInvoices.reduce((max, inv) => {
        const num = parseInt(inv.invoiceNumber.replace(/\D/g, "")) || 0;
        return num > max ? num : max;
      }, 0);
      const invoiceNumber = `INV-${String(maxNum + 1).padStart(4, "0")}`;

      const contractValue = parseFloat(project.budgetAmount || "0");

      const snapshotData: Array<{
        taskId: number;
        taskTitle: string;
        taskBudget: number;
        percentComplete: number;
        earnedToDate: number;
        previouslyBilled: number;
        amountDue: number;
        remainingBalance: number;
      }> = [];

      let invoiceTotal = 0;

      for (const update of taskUpdates) {
        const task = projectTasks.find(t => t.id === update.taskId);
        if (!task) continue;

        const taskBudget = parseFloat(update.taskBudget || task.taskBudget || "0");
        let pctComplete = Math.min(100, Math.max(0, parseFloat(update.percentComplete || "0")));

        const earnedToDate = Math.round((taskBudget * pctComplete / 100) * 100) / 100;

        let previouslyBilled = 0;
        for (const inv of existingInvoices) {
          if (inv.status === "draft" && inv.id !== undefined) continue;
          const snapshots = await storage.getProgressSnapshots(inv.id);
          const taskSnap = snapshots.find(s => s.taskId === update.taskId);
          if (taskSnap) {
            previouslyBilled += parseFloat(taskSnap.amountDue || "0");
          }
        }

        let amountDue = Math.max(0, earnedToDate - previouslyBilled);
        if (previouslyBilled + amountDue > taskBudget) {
          amountDue = Math.max(0, taskBudget - previouslyBilled);
        }
        const remainingBalance = Math.max(0, taskBudget - previouslyBilled - amountDue);

        amountDue = Math.round(amountDue * 100) / 100;

        snapshotData.push({
          taskId: update.taskId,
          taskTitle: task.title,
          taskBudget,
          percentComplete: pctComplete,
          earnedToDate,
          previouslyBilled,
          amountDue,
          remainingBalance: Math.round(remainingBalance * 100) / 100,
        });

        invoiceTotal += amountDue;

        await storage.updateTask(update.taskId, {
          taskBudget: String(taskBudget),
          percentComplete: String(pctComplete),
        });
      }

      if (invoiceTotal > contractValue) {
        invoiceTotal = contractValue;
      }

      const invoice = await storage.createInvoice({
        invoiceNumber,
        type: "progress",
        clientId,
        projectId,
        date,
        dueDate: dueDate || null,
        status: "draft",
        subtotal: String(Math.round(invoiceTotal * 100) / 100),
        tax: "0",
        total: String(Math.round(invoiceTotal * 100) / 100),
        notes: notes || null,
      });

      for (const snap of snapshotData) {
        await storage.createProgressSnapshot({
          invoiceId: invoice.id,
          taskId: snap.taskId,
          taskTitle: snap.taskTitle,
          taskBudget: String(snap.taskBudget),
          percentComplete: String(snap.percentComplete),
          earnedToDate: String(snap.earnedToDate),
          previouslyBilled: String(snap.previouslyBilled),
          amountDue: String(snap.amountDue),
          remainingBalance: String(snap.remainingBalance),
        });

        await storage.createInvoiceLineItem({
          invoiceId: invoice.id,
          description: snap.taskTitle,
          quantity: "1",
          rate: String(snap.amountDue),
          amount: String(snap.amountDue),
        });
      }

      res.status(201).json(invoice);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to create progress invoice" });
    }
  });

  app.post("/api/invoices/:id/finalize", async (req, res) => {
    const invoice = await storage.getInvoice(Number(req.params.id));
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    if (invoice.status !== "draft") {
      return res.status(400).json({ message: "Only draft invoices can be finalized" });
    }
    const updated = await storage.updateInvoice(invoice.id, { status: "sent" });
    res.json(updated);
  });

  // Payments
  app.get("/api/payments", async (_req, res) => {
    const data = await storage.getPayments();
    res.json(data);
  });

  app.post("/api/payments", async (req, res) => {
    const payment = await storage.createPayment(req.body);
    // Update invoice status if fully paid
    const invoice = await storage.getInvoice(payment.invoiceId);
    if (invoice) {
      const allPayments = await storage.getPaymentsByInvoice(invoice.id);
      const totalPaid = allPayments.reduce((s, p) => s + parseFloat(p.amount || "0"), 0);
      const invoiceTotal = parseFloat(invoice.total || "0");
      if (totalPaid >= invoiceTotal) {
        await storage.updateInvoice(invoice.id, { status: "paid" });
      }
    }
    res.status(201).json(payment);
  });

  app.delete("/api/payments/:id", async (req, res) => {
    await storage.deletePayment(Number(req.params.id));
    res.status(204).send();
  });

  // ==================== Strategic Planning Module Routes ====================

  app.get("/api/strategic-plans", async (_req, res) => {
    const plans = await storage.getStrategicPlans();
    res.json(plans);
  });

  app.get("/api/projects/:projectId/strategic-plan", async (req, res) => {
    const plan = await storage.getStrategicPlanByProject(Number(req.params.projectId));
    res.json(plan || null);
  });

  app.post("/api/projects/:projectId/strategic-plan", async (req, res) => {
    const projectId = Number(req.params.projectId);
    const existing = await storage.getStrategicPlanByProject(projectId);
    if (existing) return res.json(existing);
    const project = await storage.getProject(projectId);
    if (!project) return res.status(404).json({ error: "Project not found" });
    const plan = await storage.createStrategicPlan({
      projectId,
      clientId: project.clientId,
      title: req.body.title || `Strategic Plan - ${project.name}`,
      status: "draft",
    });
    res.status(201).json(plan);
  });

  app.patch("/api/strategic-plans/:id", async (req, res) => {
    const plan = await storage.updateStrategicPlan(Number(req.params.id), req.body);
    res.json(plan);
  });

  app.get("/api/strategic-plans/:planId/swot", async (req, res) => {
    res.json(await storage.getSwotItems(Number(req.params.planId)));
  });
  app.post("/api/strategic-plans/:planId/swot", async (req, res) => {
    const item = await storage.createSwotItem({ ...req.body, planId: Number(req.params.planId) });
    res.status(201).json(item);
  });
  app.patch("/api/swot/:id", async (req, res) => {
    res.json(await storage.updateSwotItem(Number(req.params.id), req.body));
  });
  app.delete("/api/swot/:id", async (req, res) => {
    await storage.deleteSwotItem(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/strategic-plans/:planId/stakeholders", async (req, res) => {
    res.json(await storage.getStakeholderInputs(Number(req.params.planId)));
  });
  app.post("/api/strategic-plans/:planId/stakeholders", async (req, res) => {
    const item = await storage.createStakeholderInput({ ...req.body, planId: Number(req.params.planId) });
    res.status(201).json(item);
  });
  app.patch("/api/stakeholders/:id", async (req, res) => {
    res.json(await storage.updateStakeholderInput(Number(req.params.id), req.body));
  });
  app.delete("/api/stakeholders/:id", async (req, res) => {
    await storage.deleteStakeholderInput(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/strategic-plans/:planId/mvv", async (req, res) => {
    res.json(await storage.getMissionVisionValues(Number(req.params.planId)));
  });
  app.post("/api/strategic-plans/:planId/mvv", async (req, res) => {
    const item = await storage.createMissionVisionValue({ ...req.body, planId: Number(req.params.planId) });
    res.status(201).json(item);
  });
  app.patch("/api/mvv/:id", async (req, res) => {
    res.json(await storage.updateMissionVisionValue(Number(req.params.id), req.body));
  });
  app.delete("/api/mvv/:id", async (req, res) => {
    await storage.deleteMissionVisionValue(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/strategic-plans/:planId/goals", async (req, res) => {
    res.json(await storage.getGoals(Number(req.params.planId)));
  });
  app.post("/api/strategic-plans/:planId/goals", async (req, res) => {
    const item = await storage.createGoal({ ...req.body, planId: Number(req.params.planId) });
    res.status(201).json(item);
  });
  app.patch("/api/goals/:id", async (req, res) => {
    res.json(await storage.updateGoal(Number(req.params.id), req.body));
  });
  app.delete("/api/goals/:id", async (req, res) => {
    await storage.deleteGoal(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/goals/:goalId/objectives", async (req, res) => {
    res.json(await storage.getObjectives(Number(req.params.goalId)));
  });
  app.post("/api/goals/:goalId/objectives", async (req, res) => {
    const item = await storage.createObjective({ ...req.body, goalId: Number(req.params.goalId) });
    res.status(201).json(item);
  });
  app.patch("/api/objectives/:id", async (req, res) => {
    res.json(await storage.updateObjective(Number(req.params.id), req.body));
  });
  app.delete("/api/objectives/:id", async (req, res) => {
    await storage.deleteObjective(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/objectives/:objectiveId/implementation", async (req, res) => {
    res.json(await storage.getImplementationItems(Number(req.params.objectiveId)));
  });
  app.post("/api/objectives/:objectiveId/implementation", async (req, res) => {
    const item = await storage.createImplementationItem({ ...req.body, objectiveId: Number(req.params.objectiveId) });
    res.status(201).json(item);
  });
  app.patch("/api/implementation/:id", async (req, res) => {
    res.json(await storage.updateImplementationItem(Number(req.params.id), req.body));
  });
  app.delete("/api/implementation/:id", async (req, res) => {
    await storage.deleteImplementationItem(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/strategic-plans/:planId/metrics", async (req, res) => {
    res.json(await storage.getPerformanceMetrics(Number(req.params.planId)));
  });
  app.post("/api/strategic-plans/:planId/metrics", async (req, res) => {
    const item = await storage.createPerformanceMetric({ ...req.body, planId: Number(req.params.planId) });
    res.status(201).json(item);
  });
  app.patch("/api/metrics/:id", async (req, res) => {
    res.json(await storage.updatePerformanceMetric(Number(req.params.id), req.body));
  });
  app.delete("/api/metrics/:id", async (req, res) => {
    await storage.deletePerformanceMetric(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/strategic-plans/:planId/sections", async (req, res) => {
    res.json(await storage.getPlanSections(Number(req.params.planId)));
  });
  app.post("/api/strategic-plans/:planId/sections", async (req, res) => {
    const item = await storage.createPlanSection({ ...req.body, planId: Number(req.params.planId) });
    res.status(201).json(item);
  });
  app.patch("/api/plan-sections/:id", async (req, res) => {
    res.json(await storage.updatePlanSection(Number(req.params.id), req.body));
  });
  app.delete("/api/plan-sections/:id", async (req, res) => {
    await storage.deletePlanSection(Number(req.params.id));
    res.status(204).send();
  });

  // ==================== Standards of Cover Module Routes ====================

  app.get("/api/soc-reports", async (_req, res) => {
    const reports = await storage.getSocReports();
    res.json(reports);
  });

  app.get("/api/projects/:projectId/soc-report", async (req, res) => {
    const report = await storage.getSocReportByProject(Number(req.params.projectId));
    res.json(report || null);
  });

  app.post("/api/projects/:projectId/soc-report", async (req, res) => {
    const projectId = Number(req.params.projectId);
    const existing = await storage.getSocReportByProject(projectId);
    if (existing) return res.json(existing);
    const project = await storage.getProject(projectId);
    if (!project) return res.status(404).json({ error: "Project not found" });
    const report = await storage.createSocReport({
      projectId,
      clientId: project.clientId,
      title: req.body.title || `Standards of Cover - ${project.name}`,
      status: "draft",
    });
    res.status(201).json(report);
  });

  app.patch("/api/soc-reports/:id", async (req, res) => {
    res.json(await storage.updateSocReport(Number(req.params.id), req.body));
  });

  app.get("/api/soc-reports/:reportId/community-profiles", async (req, res) => {
    res.json(await storage.getCommunityProfiles(Number(req.params.reportId)));
  });
  app.post("/api/soc-reports/:reportId/community-profiles", async (req, res) => {
    const item = await storage.createCommunityProfile({ ...req.body, socReportId: Number(req.params.reportId) });
    res.status(201).json(item);
  });
  app.patch("/api/community-profiles/:id", async (req, res) => {
    res.json(await storage.updateCommunityProfile(Number(req.params.id), req.body));
  });
  app.delete("/api/community-profiles/:id", async (req, res) => {
    await storage.deleteCommunityProfile(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/soc-reports/:reportId/risk-assessments", async (req, res) => {
    res.json(await storage.getRiskAssessments(Number(req.params.reportId)));
  });
  app.post("/api/soc-reports/:reportId/risk-assessments", async (req, res) => {
    const item = await storage.createRiskAssessment({ ...req.body, socReportId: Number(req.params.reportId) });
    res.status(201).json(item);
  });
  app.patch("/api/risk-assessments/:id", async (req, res) => {
    res.json(await storage.updateRiskAssessment(Number(req.params.id), req.body));
  });
  app.delete("/api/risk-assessments/:id", async (req, res) => {
    await storage.deleteRiskAssessment(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/soc-reports/:reportId/call-volume", async (req, res) => {
    res.json(await storage.getCallVolumeData(Number(req.params.reportId)));
  });
  app.post("/api/soc-reports/:reportId/call-volume", async (req, res) => {
    const item = await storage.createCallVolumeData({ ...req.body, socReportId: Number(req.params.reportId) });
    res.status(201).json(item);
  });
  app.patch("/api/call-volume/:id", async (req, res) => {
    res.json(await storage.updateCallVolumeData(Number(req.params.id), req.body));
  });
  app.delete("/api/call-volume/:id", async (req, res) => {
    await storage.deleteCallVolumeData(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/soc-reports/:reportId/deployment", async (req, res) => {
    res.json(await storage.getDeploymentAnalysis(Number(req.params.reportId)));
  });
  app.post("/api/soc-reports/:reportId/deployment", async (req, res) => {
    const item = await storage.createDeploymentAnalysis({ ...req.body, socReportId: Number(req.params.reportId) });
    res.status(201).json(item);
  });
  app.patch("/api/deployment/:id", async (req, res) => {
    res.json(await storage.updateDeploymentAnalysis(Number(req.params.id), req.body));
  });
  app.delete("/api/deployment/:id", async (req, res) => {
    await storage.deleteDeploymentAnalysis(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/soc-reports/:reportId/staffing", async (req, res) => {
    res.json(await storage.getStaffingScenarios(Number(req.params.reportId)));
  });
  app.post("/api/soc-reports/:reportId/staffing", async (req, res) => {
    const item = await storage.createStaffingScenario({ ...req.body, socReportId: Number(req.params.reportId) });
    res.status(201).json(item);
  });
  app.patch("/api/staffing/:id", async (req, res) => {
    res.json(await storage.updateStaffingScenario(Number(req.params.id), req.body));
  });
  app.delete("/api/staffing/:id", async (req, res) => {
    await storage.deleteStaffingScenario(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/soc-reports/:reportId/apparatus", async (req, res) => {
    res.json(await storage.getApparatusInventory(Number(req.params.reportId)));
  });
  app.post("/api/soc-reports/:reportId/apparatus", async (req, res) => {
    const item = await storage.createApparatusInventory({ ...req.body, socReportId: Number(req.params.reportId) });
    res.status(201).json(item);
  });
  app.patch("/api/apparatus/:id", async (req, res) => {
    res.json(await storage.updateApparatusInventory(Number(req.params.id), req.body));
  });
  app.delete("/api/apparatus/:id", async (req, res) => {
    await storage.deleteApparatusInventory(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/soc-reports/:reportId/stations", async (req, res) => {
    res.json(await storage.getStationAnalysis(Number(req.params.reportId)));
  });
  app.post("/api/soc-reports/:reportId/stations", async (req, res) => {
    const item = await storage.createStationAnalysis({ ...req.body, socReportId: Number(req.params.reportId) });
    res.status(201).json(item);
  });
  app.patch("/api/stations/:id", async (req, res) => {
    res.json(await storage.updateStationAnalysis(Number(req.params.id), req.body));
  });
  app.delete("/api/stations/:id", async (req, res) => {
    await storage.deleteStationAnalysis(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/soc-reports/:reportId/compliance", async (req, res) => {
    res.json(await storage.getComplianceBenchmarks(Number(req.params.reportId)));
  });
  app.post("/api/soc-reports/:reportId/compliance", async (req, res) => {
    const item = await storage.createComplianceBenchmark({ ...req.body, socReportId: Number(req.params.reportId) });
    res.status(201).json(item);
  });
  app.patch("/api/compliance/:id", async (req, res) => {
    res.json(await storage.updateComplianceBenchmark(Number(req.params.id), req.body));
  });
  app.delete("/api/compliance/:id", async (req, res) => {
    await storage.deleteComplianceBenchmark(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/soc-reports/:reportId/sections", async (req, res) => {
    res.json(await storage.getSocSections(Number(req.params.reportId)));
  });
  app.post("/api/soc-reports/:reportId/sections", async (req, res) => {
    const item = await storage.createSocSection({ ...req.body, socReportId: Number(req.params.reportId) });
    res.status(201).json(item);
  });
  app.patch("/api/soc-sections/:id", async (req, res) => {
    res.json(await storage.updateSocSection(Number(req.params.id), req.body));
  });
  app.delete("/api/soc-sections/:id", async (req, res) => {
    await storage.deleteSocSection(Number(req.params.id));
    res.status(204).send();
  });

  return httpServer;
}
