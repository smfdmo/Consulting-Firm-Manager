import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";
import {
  clients, contacts, associates, projects, projectAssignments, associateInvoices, tasks, timeEntries, expenses, invoices, invoiceLineItems, payments,
  type InsertClient, type Client,
  type InsertContact, type Contact,
  type InsertAssociate, type Associate,
  type InsertProject, type Project,
  type InsertProjectAssignment, type ProjectAssignment,
  type InsertAssociateInvoice, type AssociateInvoice,
  type InsertTask, type Task,
  type InsertTimeEntry, type TimeEntry,
  type InsertExpense, type Expense,
  type InsertInvoice, type Invoice,
  type InsertInvoiceLineItem, type InvoiceLineItem,
  type InsertPayment, type Payment,
} from "@shared/schema";

export interface IStorage {
  getClients(): Promise<Client[]>;
  getClient(id: number): Promise<Client | undefined>;
  createClient(data: InsertClient): Promise<Client>;
  updateClient(id: number, data: Partial<InsertClient>): Promise<Client | undefined>;
  deleteClient(id: number): Promise<void>;

  getContactsByClient(clientId: number): Promise<Contact[]>;
  createContact(data: InsertContact): Promise<Contact>;
  updateContact(id: number, data: Partial<InsertContact>): Promise<Contact | undefined>;
  deleteContact(id: number): Promise<void>;

  getAssociates(): Promise<Associate[]>;
  getAssociate(id: number): Promise<Associate | undefined>;
  createAssociate(data: InsertAssociate): Promise<Associate>;
  updateAssociate(id: number, data: Partial<InsertAssociate>): Promise<Associate | undefined>;
  deleteAssociate(id: number): Promise<void>;

  getProjects(): Promise<Project[]>;
  getProject(id: number): Promise<Project | undefined>;
  getProjectsByClient(clientId: number): Promise<Project[]>;
  createProject(data: InsertProject): Promise<Project>;
  updateProject(id: number, data: Partial<InsertProject>): Promise<Project | undefined>;
  deleteProject(id: number): Promise<void>;

  getProjectAssignments(projectId: number): Promise<ProjectAssignment[]>;
  getAssignmentsByAssociate(associateId: number): Promise<ProjectAssignment[]>;
  createProjectAssignment(data: InsertProjectAssignment): Promise<ProjectAssignment>;
  deleteProjectAssignment(id: number): Promise<void>;

  getAssociateInvoices(): Promise<AssociateInvoice[]>;
  getAssociateInvoicesByAssociate(associateId: number): Promise<AssociateInvoice[]>;
  createAssociateInvoice(data: InsertAssociateInvoice): Promise<AssociateInvoice>;
  updateAssociateInvoice(id: number, data: Partial<InsertAssociateInvoice>): Promise<AssociateInvoice | undefined>;
  deleteAssociateInvoice(id: number): Promise<void>;

  getTasks(): Promise<Task[]>;
  getTasksByProject(projectId: number): Promise<Task[]>;
  createTask(data: InsertTask): Promise<Task>;
  updateTask(id: number, data: Partial<InsertTask>): Promise<Task | undefined>;
  deleteTask(id: number): Promise<void>;

  getTimeEntries(): Promise<TimeEntry[]>;
  getTimeEntriesByProject(projectId: number): Promise<TimeEntry[]>;
  createTimeEntry(data: InsertTimeEntry): Promise<TimeEntry>;
  updateTimeEntry(id: number, data: Partial<InsertTimeEntry>): Promise<TimeEntry | undefined>;
  deleteTimeEntry(id: number): Promise<void>;

  getExpenses(): Promise<Expense[]>;
  getExpensesByProject(projectId: number): Promise<Expense[]>;
  createExpense(data: InsertExpense): Promise<Expense>;
  updateExpense(id: number, data: Partial<InsertExpense>): Promise<Expense | undefined>;
  deleteExpense(id: number): Promise<void>;

  getInvoices(): Promise<Invoice[]>;
  getInvoice(id: number): Promise<Invoice | undefined>;
  createInvoice(data: InsertInvoice): Promise<Invoice>;
  updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice | undefined>;
  deleteInvoice(id: number): Promise<void>;

  getInvoiceLineItems(invoiceId: number): Promise<InvoiceLineItem[]>;
  createInvoiceLineItem(data: InsertInvoiceLineItem): Promise<InvoiceLineItem>;
  deleteInvoiceLineItems(invoiceId: number): Promise<void>;

  getPayments(): Promise<Payment[]>;
  getPaymentsByInvoice(invoiceId: number): Promise<Payment[]>;
  createPayment(data: InsertPayment): Promise<Payment>;
  deletePayment(id: number): Promise<void>;

  getDashboardStats(): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  async getClients(): Promise<Client[]> {
    return db.select().from(clients).orderBy(desc(clients.createdAt));
  }

  async getClient(id: number): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.id, id));
    return client;
  }

  async createClient(data: InsertClient): Promise<Client> {
    const [client] = await db.insert(clients).values(data).returning();
    return client;
  }

  async updateClient(id: number, data: Partial<InsertClient>): Promise<Client | undefined> {
    const [client] = await db.update(clients).set(data).where(eq(clients.id, id)).returning();
    return client;
  }

  async deleteClient(id: number): Promise<void> {
    await db.delete(contacts).where(eq(contacts.clientId, id));
    await db.delete(clients).where(eq(clients.id, id));
  }

  async getContactsByClient(clientId: number): Promise<Contact[]> {
    return db.select().from(contacts).where(eq(contacts.clientId, clientId)).orderBy(desc(contacts.isPrimary));
  }

  async createContact(data: InsertContact): Promise<Contact> {
    const [contact] = await db.insert(contacts).values(data).returning();
    return contact;
  }

  async updateContact(id: number, data: Partial<InsertContact>): Promise<Contact | undefined> {
    const [contact] = await db.update(contacts).set(data).where(eq(contacts.id, id)).returning();
    return contact;
  }

  async deleteContact(id: number): Promise<void> {
    await db.delete(contacts).where(eq(contacts.id, id));
  }

  async getAssociates(): Promise<Associate[]> {
    return db.select().from(associates).orderBy(associates.name);
  }

  async getAssociate(id: number): Promise<Associate | undefined> {
    const [assoc] = await db.select().from(associates).where(eq(associates.id, id));
    return assoc;
  }

  async createAssociate(data: InsertAssociate): Promise<Associate> {
    const [assoc] = await db.insert(associates).values(data).returning();
    return assoc;
  }

  async updateAssociate(id: number, data: Partial<InsertAssociate>): Promise<Associate | undefined> {
    const [assoc] = await db.update(associates).set(data).where(eq(associates.id, id)).returning();
    return assoc;
  }

  async deleteAssociate(id: number): Promise<void> {
    await db.delete(associates).where(eq(associates.id, id));
  }

  async getProjects(): Promise<Project[]> {
    return db.select().from(projects).orderBy(desc(projects.createdAt));
  }

  async getProject(id: number): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project;
  }

  async getProjectsByClient(clientId: number): Promise<Project[]> {
    return db.select().from(projects).where(eq(projects.clientId, clientId));
  }

  async createProject(data: InsertProject): Promise<Project> {
    const [project] = await db.insert(projects).values(data).returning();
    return project;
  }

  async updateProject(id: number, data: Partial<InsertProject>): Promise<Project | undefined> {
    const [project] = await db.update(projects).set(data).where(eq(projects.id, id)).returning();
    return project;
  }

  async deleteProject(id: number): Promise<void> {
    await db.delete(projectAssignments).where(eq(projectAssignments.projectId, id));
    await db.delete(projects).where(eq(projects.id, id));
  }

  async getProjectAssignments(projectId: number): Promise<ProjectAssignment[]> {
    return db.select().from(projectAssignments).where(eq(projectAssignments.projectId, projectId));
  }

  async getAssignmentsByAssociate(associateId: number): Promise<ProjectAssignment[]> {
    return db.select().from(projectAssignments).where(eq(projectAssignments.associateId, associateId));
  }

  async createProjectAssignment(data: InsertProjectAssignment): Promise<ProjectAssignment> {
    const [assignment] = await db.insert(projectAssignments).values(data).returning();
    return assignment;
  }

  async deleteProjectAssignment(id: number): Promise<void> {
    await db.delete(projectAssignments).where(eq(projectAssignments.id, id));
  }

  async getAssociateInvoices(): Promise<AssociateInvoice[]> {
    return db.select().from(associateInvoices).orderBy(desc(associateInvoices.date));
  }

  async getAssociateInvoicesByAssociate(associateId: number): Promise<AssociateInvoice[]> {
    return db.select().from(associateInvoices).where(eq(associateInvoices.associateId, associateId)).orderBy(desc(associateInvoices.date));
  }

  async createAssociateInvoice(data: InsertAssociateInvoice): Promise<AssociateInvoice> {
    const [inv] = await db.insert(associateInvoices).values(data).returning();
    return inv;
  }

  async updateAssociateInvoice(id: number, data: Partial<InsertAssociateInvoice>): Promise<AssociateInvoice | undefined> {
    const [inv] = await db.update(associateInvoices).set(data).where(eq(associateInvoices.id, id)).returning();
    return inv;
  }

  async deleteAssociateInvoice(id: number): Promise<void> {
    await db.delete(associateInvoices).where(eq(associateInvoices.id, id));
  }

  async getTasks(): Promise<Task[]> {
    return db.select().from(tasks).orderBy(desc(tasks.createdAt));
  }

  async getTasksByProject(projectId: number): Promise<Task[]> {
    return db.select().from(tasks).where(eq(tasks.projectId, projectId));
  }

  async createTask(data: InsertTask): Promise<Task> {
    const [task] = await db.insert(tasks).values(data).returning();
    return task;
  }

  async updateTask(id: number, data: Partial<InsertTask>): Promise<Task | undefined> {
    const [task] = await db.update(tasks).set(data).where(eq(tasks.id, id)).returning();
    return task;
  }

  async deleteTask(id: number): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  async getTimeEntries(): Promise<TimeEntry[]> {
    return db.select().from(timeEntries).orderBy(desc(timeEntries.date));
  }

  async getTimeEntriesByProject(projectId: number): Promise<TimeEntry[]> {
    return db.select().from(timeEntries).where(eq(timeEntries.projectId, projectId));
  }

  async createTimeEntry(data: InsertTimeEntry): Promise<TimeEntry> {
    const [entry] = await db.insert(timeEntries).values(data).returning();
    return entry;
  }

  async updateTimeEntry(id: number, data: Partial<InsertTimeEntry>): Promise<TimeEntry | undefined> {
    const [entry] = await db.update(timeEntries).set(data).where(eq(timeEntries.id, id)).returning();
    return entry;
  }

  async deleteTimeEntry(id: number): Promise<void> {
    await db.delete(timeEntries).where(eq(timeEntries.id, id));
  }

  async getExpenses(): Promise<Expense[]> {
    return db.select().from(expenses).orderBy(desc(expenses.date));
  }

  async getExpensesByProject(projectId: number): Promise<Expense[]> {
    return db.select().from(expenses).where(eq(expenses.projectId, projectId));
  }

  async createExpense(data: InsertExpense): Promise<Expense> {
    const [expense] = await db.insert(expenses).values(data).returning();
    return expense;
  }

  async updateExpense(id: number, data: Partial<InsertExpense>): Promise<Expense | undefined> {
    const [expense] = await db.update(expenses).set(data).where(eq(expenses.id, id)).returning();
    return expense;
  }

  async deleteExpense(id: number): Promise<void> {
    await db.delete(expenses).where(eq(expenses.id, id));
  }

  async getInvoices(): Promise<Invoice[]> {
    return db.select().from(invoices).orderBy(desc(invoices.createdAt));
  }

  async getInvoice(id: number): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    return invoice;
  }

  async createInvoice(data: InsertInvoice): Promise<Invoice> {
    const [invoice] = await db.insert(invoices).values(data).returning();
    return invoice;
  }

  async updateInvoice(id: number, data: Partial<InsertInvoice>): Promise<Invoice | undefined> {
    const [invoice] = await db.update(invoices).set(data).where(eq(invoices.id, id)).returning();
    return invoice;
  }

  async deleteInvoice(id: number): Promise<void> {
    await db.delete(invoiceLineItems).where(eq(invoiceLineItems.invoiceId, id));
    await db.delete(invoices).where(eq(invoices.id, id));
  }

  async getInvoiceLineItems(invoiceId: number): Promise<InvoiceLineItem[]> {
    return db.select().from(invoiceLineItems).where(eq(invoiceLineItems.invoiceId, invoiceId));
  }

  async createInvoiceLineItem(data: InsertInvoiceLineItem): Promise<InvoiceLineItem> {
    const [item] = await db.insert(invoiceLineItems).values(data).returning();
    return item;
  }

  async deleteInvoiceLineItems(invoiceId: number): Promise<void> {
    await db.delete(invoiceLineItems).where(eq(invoiceLineItems.invoiceId, invoiceId));
  }

  async getPayments(): Promise<Payment[]> {
    return db.select().from(payments).orderBy(desc(payments.date));
  }

  async getPaymentsByInvoice(invoiceId: number): Promise<Payment[]> {
    return db.select().from(payments).where(eq(payments.invoiceId, invoiceId));
  }

  async createPayment(data: InsertPayment): Promise<Payment> {
    const [payment] = await db.insert(payments).values(data).returning();
    return payment;
  }

  async deletePayment(id: number): Promise<void> {
    await db.delete(payments).where(eq(payments.id, id));
  }

  async getDashboardStats(): Promise<any> {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const allTimeEntries = await db.select().from(timeEntries);
    const allExpenses = await db.select().from(expenses);
    const allInvoices = await db.select().from(invoices);
    const allProjects = await db.select().from(projects);
    const allTasks = await db.select().from(tasks);

    const activeProjects = allProjects.filter(p => p.status === "active");

    const weekStr = startOfWeek.toISOString().split("T")[0];
    const monthStr = startOfMonth.toISOString().split("T")[0];

    const hoursThisWeek = { SPS: 0, MJPSA: 0 };
    const hoursThisMonth = { SPS: 0, MJPSA: 0 };
    let unbilledHours = 0;
    let unbilledAmount = 0;

    for (const entry of allTimeEntries) {
      const dur = parseFloat(entry.duration || "0");
      const rate = parseFloat(entry.rate || "0");
      const entity = entry.performedByEntity as "SPS" | "MJPSA";
      if (entry.date && entry.date >= weekStr) {
        hoursThisWeek[entity] = (hoursThisWeek[entity] || 0) + dur;
      }
      if (entry.date && entry.date >= monthStr) {
        hoursThisMonth[entity] = (hoursThisMonth[entity] || 0) + dur;
      }
      if (entry.billable && !entry.invoiced) {
        unbilledHours += dur;
        unbilledAmount += dur * rate;
      }
    }

    const openInvoices = allInvoices.filter(i => i.status === "sent" || i.status === "overdue");
    const overdueInvoices = allInvoices.filter(i => i.status === "overdue");
    const upcomingTasks = allTasks
      .filter(t => t.dueDate && t.status !== "done")
      .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
      .slice(0, 5);

    const totalRevenue = allInvoices
      .filter(i => i.type === "external" && i.status === "paid")
      .reduce((sum, i) => sum + parseFloat(i.total || "0"), 0);

    return {
      activeProjectCount: activeProjects.length,
      hoursThisWeek,
      hoursThisMonth,
      unbilledHours: Math.round(unbilledHours * 100) / 100,
      unbilledAmount: Math.round(unbilledAmount * 100) / 100,
      openInvoiceCount: openInvoices.length,
      openInvoiceTotal: openInvoices.reduce((s, i) => s + parseFloat(i.total || "0"), 0),
      overdueInvoiceCount: overdueInvoices.length,
      upcomingDeadlines: upcomingTasks,
      totalRevenue,
      totalProjects: allProjects.length,
      totalClients: (await db.select().from(clients)).length,
    };
  }
}

export const storage = new DatabaseStorage();
