import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import { storage } from "./storage";
import { storageProvider } from "./storage-provider";
import { db } from "./db";
import { uploads, intakePackages as intakePackagesTable, users as usersTable } from "@shared/schema";
import { eq } from "drizzle-orm";
import {
  insertProjectSchema, insertProjectAssignmentSchema, insertAssociateInvoiceSchema, insertProjectUpdateSchema,
} from "@shared/schema";
import { z } from "zod";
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

  async function buildPortalDataCollection(clientId: number) {
    const projects = await storage.getProjects();
    const clientProjects = projects.filter(p => p.clientId === clientId);
    const result: any[] = [];
    for (const proj of clientProjects) {
      const packages = await storage.getIntakePackages(proj.id);
      for (const pkg of packages) {
        const items = await storage.getIntakeItems(pkg.id);
        const visibleItems = items.filter(i => i.status !== "Not Sent");
        if (visibleItems.length > 0) {
          const itemsWithSubmissions = await Promise.all(visibleItems.map(async (item) => {
            const submissions = await storage.getIntakeSubmissions(item.id);
            const subsWithFiles = await Promise.all(submissions.map(async (sub) => {
              const files = await storage.getSubmissionFiles(sub.id);
              return { ...sub, files };
            }));
            const comments = await storage.getIntakeComments(item.id);
            return { ...item, submissions: subsWithFiles, comments };
          }));
          result.push({ project: proj, package: pkg, items: itemsWithSubmissions });
        }
      }
    }
    return result;
  }

  app.get("/api/portal/preview/:clientId/data-collection", requireAuth, async (req, res) => {
    const clientId = Number(req.params.clientId);
    res.json(await buildPortalDataCollection(clientId));
  });

  app.get("/api/portal/:token/data-collection", async (req, res) => {
    const client = await storage.getClientByPortalToken(req.params.token);
    if (!client) return res.status(404).json({ message: "Invalid portal link" });
    res.json(await buildPortalDataCollection(client.id));
  });

  app.post("/api/portal/submit/:itemId", async (req, res) => {
    const intakeUploadPortal = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });
    intakeUploadPortal.array("files", 10)(req, res, async (err: any) => {
      if (err) return res.status(400).json({ message: err.message });
      const itemId = Number(req.params.itemId);
      const item = await storage.getIntakeItem(itemId);
      if (!item) return res.status(404).json({ message: "Item not found" });
      if (item.status === "Not Sent" || item.status === "Approved") {
        return res.status(400).json({ message: "This item is not accepting submissions" });
      }

      const submission = await storage.createIntakeSubmission({
        intakeItemId: itemId,
        submittedByUserId: 0,
        status: "Submitted",
        notes: req.body.notes || null,
      });

      const files = (req.files as Express.Multer.File[]) || [];
      let projectId = 0;
      const pkgRows = await db.select().from(intakePackagesTable).where(eq(intakePackagesTable.id, item.packageId));
      if (pkgRows.length > 0) projectId = pkgRows[0].projectId;

      for (const f of files) {
        const result = await storageProvider.saveSubmissionFile({
          projectId,
          itemId,
          fileName: f.originalname,
          buffer: f.buffer,
          mimeType: f.mimetype,
        });
        await storage.createSubmissionFile({
          submissionId: submission.id,
          storageProvider: "disk",
          fileName: f.originalname,
          mimeType: f.mimetype,
          fileSize: result.fileSize,
          checksumSha256: result.checksumSha256,
          storageKey: result.storageKey,
          version: 1,
        });
      }

      const oldStatus = item.status;
      if (oldStatus !== "Submitted") {
        await storage.updateIntakeItem(itemId, { status: "Submitted" });
        await storage.createIntakeStatusHistory({
          intakeItemId: itemId,
          oldStatus: oldStatus!,
          newStatus: "Submitted",
          changedByUserId: 0,
        });
      }

      if (item.assignedInternalUserId) {
        await storage.createNotification({
          userId: item.assignedInternalUserId,
          type: "submission_received",
          title: "New Client Submission",
          body: `Client submitted data for "${item.title}"`,
          link: `/projects/${projectId}/data-collection`,
          isRead: false,
        });
      }

      res.status(201).json({ submission });
    });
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

  const PROJECT_TYPE_TASKS: Record<string, string[]> = {
    strategic_plan: [
      "Site Visit(s) (if applicable)",
      "Task 1-A: Project Initiation",
      "Task 1-B: Acquisition of Data & Information",
      "Task 1-C: Stakeholder Input & Field Work (office hours only)",
      "Project Team Meetings (15 min., every other week)",
      "Component A: General Summary of the Community & Constituents",
      "Component B: Analysis & Summary of Services Provided",
      "Staffing",
      "Special Operations",
      "Review of performance goals, objectives, and measures",
      "Component H: Conclusions, & Recommendations",
      "Team Revisions after Technical Review",
    ],
    standards_of_cover: [
      "Site Visit(s) (if applicable)",
      "Task 1-A: Project Initiation",
      "Task 1-B: Acquisition of Data & Information",
      "Task 1-C: Stakeholder Input & Field Work (office hours only)",
      "Project Team Meetings (15 min., every other week)",
      "Component A: General Summary of the Community & Constituents",
      "Component B: Analysis & Summary of Services Provided",
      "Staffing",
      "Special Operations",
      "Review of performance goals, objectives, and measures",
      "Component H: Conclusions, & Recommendations",
      "Team Revisions after Technical Review",
    ],
    community_risk_assessment: [
      "Site Visit(s) (if applicable)",
      "Task 1-A: Project Initiation",
      "Task 1-B: Acquisition of Data & Information",
      "Task 1-C: Stakeholder Input & Community Engagement",
      "Project Team Meetings (15 min., every other week)",
      "Community Risk Identification & Hazard Analysis",
      "Risk Classification & Prioritization",
      "Vulnerability Assessment",
      "Community Demographics & Growth Analysis",
      "Historical Incident Data Analysis",
      "Resource Capability Assessment",
      "Risk Reduction Strategies & Recommendations",
      "Draft Report & Review",
      "Final Report Delivery",
    ],
    fire_department_assessment: [
      "Site Visit(s) (if applicable)",
      "Task 1-A: Project Initiation",
      "Task 1-B: Acquisition of Data & Information",
      "Task 1-C: Stakeholder Interviews & Field Work",
      "Project Team Meetings (15 min., every other week)",
      "Governance & Administration Review",
      "Financial Review & Budget Analysis",
      "Staffing & Personnel Assessment",
      "Training & Professional Development Review",
      "Operations & Service Delivery Analysis",
      "Apparatus & Equipment Assessment",
      "Facilities & Infrastructure Assessment",
      "Communications & Technology Review",
      "Recommendations & Implementation Plan",
      "Draft Report & Review",
      "Final Report Delivery",
    ],
  };

  app.post("/api/projects", async (req, res) => {
    const parsed = insertProjectSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.errors });
    const project = await storage.createProject(parsed.data);

    const taskTemplates = PROJECT_TYPE_TASKS[project.projectType || ""];
    if (taskTemplates) {
      for (const title of taskTemplates) {
        await storage.createTask({
          projectId: project.id,
          title,
          priority: "medium",
          assignedEntity: "SPS",
        });
      }
    }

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

  const STRATEGIC_PLAN_MILESTONES = [
    { phase: "Phase 1 – Initiation", title: "Project Kickoff Scheduled", offsetDays: 7, sortOrder: 1 },
    { phase: "Phase 1 – Initiation", title: "Data Collection Open", offsetDays: 7, sortOrder: 2 },
    { phase: "Phase 1 – Initiation", title: "Data Collection Due", offsetDays: 28, sortOrder: 3 },
    { phase: "Phase 2 – Discovery and Engagement", title: "Stakeholder Interviews Complete", offsetDays: 42, sortOrder: 4 },
    { phase: "Phase 2 – Discovery and Engagement", title: "Community Survey Closes", offsetDays: 35, sortOrder: 5 },
    { phase: "Phase 2 – Discovery and Engagement", title: "Leadership or Board Workshop 1 Complete", offsetDays: 45, sortOrder: 6 },
    { phase: "Phase 3 – Analysis and Drafting", title: "Draft Vision and Goals Framework Complete", offsetDays: 59, sortOrder: 7 },
    { phase: "Phase 3 – Analysis and Drafting", title: "Internal Draft Complete", offsetDays: 80, sortOrder: 8 },
    { phase: "Phase 4 – Review and Revision", title: "Draft Released to Client", offsetDays: 90, sortOrder: 9 },
    { phase: "Phase 4 – Review and Revision", title: "Client Comment Period Closes", offsetDays: 104, sortOrder: 10 },
    { phase: "Phase 4 – Review and Revision", title: "Revised Draft Complete", offsetDays: 118, sortOrder: 11 },
    { phase: "Phase 5 – Adoption and Final", title: "Board Presentation Scheduled", offsetDays: 120, sortOrder: 12 },
    { phase: "Phase 5 – Adoption and Final", title: "Final Plan Delivered", offsetDays: 123, sortOrder: 13 },
  ];

  function addDays(dateStr: string, days: number): string {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + days);
    return d.toISOString().split("T")[0];
  }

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

    const existingMilestones = await storage.getMilestones(projectId);
    if (existingMilestones.length === 0) {
      const anchorDate = project.startDate || new Date().toISOString().split("T")[0];
      for (const m of STRATEGIC_PLAN_MILESTONES) {
        await storage.createMilestone({
          projectId,
          phase: m.phase,
          title: m.title,
          offsetDays: m.offsetDays,
          dueDate: addDays(anchorDate, m.offsetDays),
          status: "not_started",
          sortOrder: m.sortOrder,
        });
      }
    }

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

  // ==================== Project Milestones Routes ====================

  app.get("/api/projects/:projectId/milestones", async (req, res) => {
    const milestones = await storage.getMilestones(Number(req.params.projectId));
    res.json(milestones);
  });

  app.post("/api/projects/:projectId/initialize-milestones", async (req, res) => {
    const projectId = Number(req.params.projectId);
    const project = await storage.getProject(projectId);
    if (!project) return res.status(404).json({ error: "Project not found" });

    const existing = await storage.getMilestones(projectId);
    if (existing.length > 0) return res.status(400).json({ error: "Milestones already exist for this project" });

    const anchorDate = project.startDate || new Date().toISOString().split("T")[0];
    const created = [];
    for (const m of STRATEGIC_PLAN_MILESTONES) {
      const milestone = await storage.createMilestone({
        projectId,
        phase: m.phase,
        title: m.title,
        offsetDays: m.offsetDays,
        dueDate: addDays(anchorDate, m.offsetDays),
        status: "not_started",
        sortOrder: m.sortOrder,
      });
      created.push(milestone);
    }
    res.status(201).json(created);
  });

  const milestoneUpdateSchema = z.object({
    status: z.enum(["not_started", "in_progress", "complete"]).optional(),
    dueDate: z.string().nullable().optional(),
    completedDate: z.string().nullable().optional(),
    title: z.string().optional(),
    phase: z.string().optional(),
    sortOrder: z.number().optional(),
  });

  app.patch("/api/milestones/:id", async (req, res) => {
    const parsed = milestoneUpdateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid data", details: parsed.error.issues });
    const milestone = await storage.updateMilestone(Number(req.params.id), parsed.data);
    res.json(milestone);
  });

  app.delete("/api/milestones/:id", async (req, res) => {
    await storage.deleteMilestone(Number(req.params.id));
    res.status(204).send();
  });

  app.post("/api/projects/:projectId/recalculate-milestones", async (req, res) => {
    const projectId = Number(req.params.projectId);
    const project = await storage.getProject(projectId);
    if (!project) return res.status(404).json({ error: "Project not found" });

    const anchorDate = project.startDate || new Date().toISOString().split("T")[0];
    const milestones = await storage.getMilestones(projectId);
    const updated = [];
    for (const m of milestones) {
      if (m.offsetDays != null) {
        const u = await storage.updateMilestone(m.id, {
          dueDate: addDays(anchorDate, m.offsetDays),
        });
        updated.push(u);
      } else {
        updated.push(m);
      }
    }
    res.json(updated);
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

  const intakeUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 },
  });

  app.get("/api/projects/:projectId/intake-packages", async (req, res) => {
    res.json(await storage.getIntakePackages(Number(req.params.projectId)));
  });
  app.post("/api/projects/:projectId/intake-packages", async (req, res) => {
    const item = await storage.createIntakePackage({ ...req.body, projectId: Number(req.params.projectId) });
    res.status(201).json(item);
  });
  app.patch("/api/intake-packages/:id", async (req, res) => {
    res.json(await storage.updateIntakePackage(Number(req.params.id), req.body));
  });
  app.delete("/api/intake-packages/:id", async (req, res) => {
    await storage.deleteIntakePackage(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/intake-packages/:packageId/items", async (req, res) => {
    res.json(await storage.getIntakeItems(Number(req.params.packageId)));
  });
  app.get("/api/intake-items/:id", async (req, res) => {
    const item = await storage.getIntakeItem(Number(req.params.id));
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json(item);
  });
  app.post("/api/intake-packages/:packageId/items", async (req, res) => {
    const item = await storage.createIntakeItem({ ...req.body, packageId: Number(req.params.packageId) });
    res.status(201).json(item);
  });
  app.patch("/api/intake-items/:id", async (req, res) => {
    res.json(await storage.updateIntakeItem(Number(req.params.id), req.body));
  });
  app.delete("/api/intake-items/:id", async (req, res) => {
    await storage.deleteIntakeItem(Number(req.params.id));
    res.status(204).send();
  });

  app.post("/api/intake-items/:id/publish", async (req, res) => {
    const item = await storage.getIntakeItem(Number(req.params.id));
    if (!item) return res.status(404).json({ message: "Item not found" });
    const oldStatus = item.status;
    const updated = await storage.updateIntakeItem(item.id, { status: "Sent" });
    await storage.createIntakeStatusHistory({
      intakeItemId: item.id,
      oldStatus: oldStatus!,
      newStatus: "Sent",
      changedByUserId: (req as any).session?.userId ?? 1,
    });
    res.json(updated);
  });

  app.post("/api/intake-items/:id/review", async (req, res) => {
    const item = await storage.getIntakeItem(Number(req.params.id));
    if (!item) return res.status(404).json({ message: "Item not found" });
    const oldStatus = item.status;
    const updated = await storage.updateIntakeItem(item.id, { status: "Under Review" });
    await storage.createIntakeStatusHistory({
      intakeItemId: item.id,
      oldStatus: oldStatus!,
      newStatus: "Under Review",
      changedByUserId: (req as any).session?.userId ?? 1,
    });
    res.json(updated);
  });

  app.post("/api/intake-items/:id/request-revision", async (req, res) => {
    const item = await storage.getIntakeItem(Number(req.params.id));
    if (!item) return res.status(404).json({ message: "Item not found" });
    const oldStatus = item.status;
    const userId = (req as any).session?.userId ?? 1;
    const updated = await storage.updateIntakeItem(item.id, { status: "Revision Requested" });
    await storage.createIntakeStatusHistory({
      intakeItemId: item.id,
      oldStatus: oldStatus!,
      newStatus: "Revision Requested",
      changedByUserId: userId,
    });
    if (req.body.comment) {
      await storage.createIntakeComment({
        intakeItemId: item.id,
        authorUserId: userId,
        body: `[Revision Request] ${req.body.comment}`,
      });
    }
    if (item.assignedClientUserId) {
      await storage.createNotification({
        userId: item.assignedClientUserId,
        type: "revision_requested",
        title: "Revision Requested",
        body: `A revision has been requested for "${item.title}"${req.body.comment ? `: ${req.body.comment}` : ""}`,
        link: `/projects/${item.packageId}/data-collection`,
        isRead: false,
      });
    }
    res.json(updated);
  });

  app.post("/api/intake-items/:id/approve", async (req, res) => {
    const item = await storage.getIntakeItem(Number(req.params.id));
    if (!item) return res.status(404).json({ message: "Item not found" });
    const oldStatus = item.status;
    const updated = await storage.updateIntakeItem(item.id, { status: "Approved" });
    await storage.createIntakeStatusHistory({
      intakeItemId: item.id,
      oldStatus: oldStatus!,
      newStatus: "Approved",
      changedByUserId: (req as any).session?.userId ?? 1,
    });
    res.json(updated);
  });

  app.get("/api/intake-items/:id/submissions", async (req, res) => {
    res.json(await storage.getIntakeSubmissions(Number(req.params.id)));
  });

  app.post("/api/intake-items/:id/submissions", intakeUpload.array("files", 10), async (req, res) => {
    const itemId = Number(req.params.id);
    const item = await storage.getIntakeItem(itemId);
    if (!item) return res.status(404).json({ message: "Item not found" });

    const userId = (req as any).session?.userId ?? 1;
    const submission = await storage.createIntakeSubmission({
      intakeItemId: itemId,
      submittedByUserId: userId,
      status: "Submitted",
      notes: req.body.notes || null,
    });

    const files = (req.files as Express.Multer.File[]) || [];
    let projectId = 0;
    const allPackages = await db.select().from(intakePackagesTable).where(eq(intakePackagesTable.id, item.packageId));
    if (allPackages.length > 0) projectId = allPackages[0].projectId;

    const savedFiles = [];
    for (const f of files) {
      const result = await storageProvider.saveSubmissionFile({
        projectId,
        itemId,
        fileName: f.originalname,
        buffer: f.buffer,
        mimeType: f.mimetype,
      });
      const sf = await storage.createSubmissionFile({
        submissionId: submission.id,
        storageProvider: "disk",
        fileName: f.originalname,
        mimeType: f.mimetype,
        fileSize: result.fileSize,
        checksumSha256: result.checksumSha256,
        storageKey: result.storageKey,
        version: 1,
      });
      savedFiles.push(sf);
    }

    const oldStatus = item.status;
    if (oldStatus !== "Submitted") {
      await storage.updateIntakeItem(itemId, { status: "Submitted" });
      await storage.createIntakeStatusHistory({
        intakeItemId: itemId,
        oldStatus: oldStatus!,
        newStatus: "Submitted",
        changedByUserId: userId,
      });
    }

    if (item.assignedInternalUserId) {
      await storage.createNotification({
        userId: item.assignedInternalUserId,
        type: "submission_received",
        title: "New Submission",
        body: `A submission has been received for "${item.title}"`,
        link: `/projects/${projectId}/data-collection`,
        isRead: false,
      });
    }

    res.status(201).json({ submission, files: savedFiles });
  });

  app.get("/api/submissions/:submissionId/files", async (req, res) => {
    res.json(await storage.getSubmissionFiles(Number(req.params.submissionId)));
  });

  app.get("/api/submission-files/:id/download", async (req, res) => {
    const file = await storage.getSubmissionFile(Number(req.params.id));
    if (!file) return res.status(404).json({ message: "File not found" });
    try {
      const buffer = await storageProvider.getSubmissionFile(file.storageKey);
      res.setHeader("Content-Disposition", `attachment; filename="${file.fileName}"`);
      res.setHeader("Content-Type", file.mimeType || "application/octet-stream");
      res.send(buffer);
    } catch {
      res.status(404).json({ message: "File not found on disk" });
    }
  });

  app.get("/api/intake-items/:id/comments", async (req, res) => {
    res.json(await storage.getIntakeComments(Number(req.params.id)));
  });
  app.post("/api/intake-items/:id/comments", async (req, res) => {
    const comment = await storage.createIntakeComment({
      ...req.body,
      intakeItemId: Number(req.params.id),
      authorUserId: (req as any).session?.userId ?? req.body.authorUserId ?? 1,
    });
    res.status(201).json(comment);
  });

  app.get("/api/intake-items/:id/history", async (req, res) => {
    res.json(await storage.getIntakeStatusHistory(Number(req.params.id)));
  });

  app.get("/api/notifications", async (req, res) => {
    const userId = (req as any).session?.userId ?? 1;
    res.json(await storage.getNotifications(userId));
  });
  app.get("/api/notifications/unread-count", async (req, res) => {
    const userId = (req as any).session?.userId ?? 1;
    const count = await storage.getUnreadNotificationCount(userId);
    res.json({ count });
  });
  app.patch("/api/notifications/:id/read", async (req, res) => {
    await storage.markNotificationRead(Number(req.params.id));
    res.json({ success: true });
  });

  app.get("/api/intake-items/:itemId/contact-entries", async (req, res) => {
    const entries = await storage.getContactEntries(Number(req.params.itemId));
    res.json(entries);
  });

  app.post("/api/intake-items/:itemId/contact-entries", async (req, res) => {
    const entry = await storage.createContactEntry({
      intakeItemId: Number(req.params.itemId),
      ...req.body,
    });
    res.status(201).json(entry);
  });

  app.patch("/api/contact-entries/:id", async (req, res) => {
    const entry = await storage.updateContactEntry(Number(req.params.id), req.body);
    res.json(entry);
  });

  app.delete("/api/contact-entries/:id", async (req, res) => {
    await storage.deleteContactEntry(Number(req.params.id));
    res.status(204).send();
  });

  app.get("/api/portal/contact-entries/:itemId", async (req, res) => {
    const entries = await storage.getContactEntries(Number(req.params.itemId));
    res.json(entries);
  });

  app.post("/api/portal/contact-entries/:itemId", async (req, res) => {
    const entry = await storage.createContactEntry({
      intakeItemId: Number(req.params.itemId),
      ...req.body,
    });
    res.status(201).json(entry);
  });

  app.patch("/api/portal/contact-entries/:id", async (req, res) => {
    const entry = await storage.updateContactEntry(Number(req.params.id), req.body);
    res.json(entry);
  });

  app.delete("/api/portal/contact-entries/:id", async (req, res) => {
    await storage.deleteContactEntry(Number(req.params.id));
    res.status(204).send();
  });

  app.post("/api/projects/:projectId/initialize-data-collection", async (req, res) => {
    const projectId = Number(req.params.projectId);
    const existing = await storage.getIntakePackages(projectId);
    if (existing.length > 0) {
      return res.json({ message: "Already initialized", packages: existing });
    }

    const defaultPackages = [
      { name: "Start Here", sortOrder: 0, isDefault: true },
      { name: "Data Tables to be Completed", sortOrder: 1, isDefault: true },
    ];

    const created = [];
    for (const pkg of defaultPackages) {
      const p = await storage.createIntakePackage({ ...pkg, projectId });
      created.push(p);
    }

    const defaultItems: Record<string, Array<{ title: string; description: string; required: boolean; itemType?: string; templateUrl?: string }>> = {
      "Start Here": [
        { title: "Organization Chart", description: "Current organizational structure diagram", required: true },
        { title: "Contact Directory", description: "Key personnel and department contact information — download the fillable template or enter contacts online", required: true, itemType: "both", templateUrl: "/Contact_Information_Template.docx" },
        { title: "Mission & Vision Statements", description: "Current mission, vision, and values statements", required: true },
        { title: "Strategic Plan (if existing)", description: "Most recent strategic plan or planning documents", required: false },
        { title: "Governing Board/Council Documents", description: "Board composition, meeting minutes, bylaws", required: false },
        { title: "Interlocal/Mutual Aid Agreements", description: "Current mutual aid and interlocal agreements", required: true },
        { title: "Policies & SOPs", description: "Current standard operating procedures and policy manuals", required: true },
        { title: "Accreditation/Certification Records", description: "ISO, CFAI, or other accreditation documentation", required: false },
        { title: "Annual Budget", description: "Current and prior fiscal year budget documents", required: true },
        { title: "Audit Reports", description: "Most recent financial audit reports (last 3 years)", required: true },
        { title: "Revenue & Expenditure Reports", description: "Detailed revenue sources and expenditure breakdown", required: true },
        { title: "Insurance/Risk Documents", description: "Insurance certificates, LOSAP, workers comp data", required: false },
      ],
      "Data Tables to be Completed": [
        { title: "Staffing & Personnel Data", description: "Current staffing levels, positions, certifications, and deployment data", required: true },
        { title: "Call Volume / Incident Data", description: "Incident reports, call volume statistics (last 3 years)", required: true },
        { title: "Response Time Data", description: "Response time statistics by district/station/unit", required: true },
        { title: "Apparatus & Equipment Inventory", description: "Fleet inventory with age, condition, and replacement schedule", required: true },
        { title: "Facility/Station Assessments", description: "Station condition reports, square footage, capacity data", required: true },
        { title: "Training Records & Certifications", description: "Training hours, certification status, compliance records", required: true },
        { title: "Performance Metrics / KPIs", description: "Key performance indicators and benchmark data", required: true },
        { title: "Community Demographics", description: "Population data, growth projections, geographic/risk profiles", required: true },
      ],
    };

    for (const pkg of created) {
      const items = defaultItems[pkg.name] || [];
      let sortOrder = 0;
      for (const item of items) {
        const createdItem = await storage.createIntakeItem({
          packageId: pkg.id,
          title: item.title,
          description: item.description,
          required: item.required,
          sortOrder: sortOrder++,
          status: "Sent",
          itemType: item.itemType || "file_upload",
          templateUrl: item.templateUrl || null,
        });
        await storage.createIntakeStatusHistory({
          intakeItemId: createdItem.id,
          oldStatus: "Not Sent",
          newStatus: "Sent",
          changedByUserId: (req as any).session?.userId ?? 1,
        });
      }
    }

    res.status(201).json({ message: "Data collection initialized and sent to client", packages: created });
  });

  app.post("/api/intake-items/:id/publish-all", async (req, res) => {
    const packageId = Number(req.params.id);
    const items = await storage.getIntakeItems(packageId);
    const userId = (req as any).session?.userId ?? 1;
    const updated = [];
    for (const item of items) {
      if (item.status === "Not Sent") {
        const u = await storage.updateIntakeItem(item.id, { status: "Sent" });
        await storage.createIntakeStatusHistory({
          intakeItemId: item.id,
          oldStatus: "Not Sent",
          newStatus: "Sent",
          changedByUserId: userId,
        });
        updated.push(u);
      }
    }
    res.json({ updated: updated.length });
  });

  app.get("/api/projects/:projectId/readiness", async (req, res) => {
    const projectId = Number(req.params.projectId);
    const packages = await storage.getIntakePackages(projectId);
    let totalItems = 0;
    let requiredItems = 0;
    let submittedCount = 0;
    let approvedCount = 0;
    let requiredSubmitted = 0;
    let requiredApproved = 0;
    let overdueCount = 0;
    const today = new Date().toISOString().split("T")[0];

    for (const pkg of packages) {
      const items = await storage.getIntakeItems(pkg.id);
      for (const item of items) {
        totalItems++;
        const isRequired = item.required;
        if (isRequired) requiredItems++;
        if (item.status === "Submitted" || item.status === "Under Review" || item.status === "Approved") {
          submittedCount++;
          if (isRequired) requiredSubmitted++;
        }
        if (item.status === "Approved") {
          approvedCount++;
          if (isRequired) requiredApproved++;
        }
        if (item.dueDate && item.dueDate < today && item.status !== "Approved") {
          overdueCount++;
        }
      }
    }

    res.json({
      totalItems,
      requiredItems,
      submittedCount,
      approvedCount,
      requiredSubmitted,
      requiredApproved,
      overdueCount,
      submittedPct: totalItems > 0 ? Math.round((submittedCount / totalItems) * 100) : 0,
      approvedPct: totalItems > 0 ? Math.round((approvedCount / totalItems) * 100) : 0,
      requiredSubmittedPct: requiredItems > 0 ? Math.round((requiredSubmitted / requiredItems) * 100) : 0,
      requiredApprovedPct: requiredItems > 0 ? Math.round((requiredApproved / requiredItems) * 100) : 0,
    });
  });

  app.get("/api/users", async (_req, res) => {
    const allUsers = await db.select().from(usersTable);
    res.json(allUsers.map((u: any) => ({ id: u.id, username: u.username, role: u.role, associateId: u.associateId })));
  });

  return httpServer;
}
