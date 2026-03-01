import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";
import {
  clients, contacts, associates, projects, projectAssignments, associateInvoices, projectUpdates, tasks, timeEntries, expenses, invoices, invoiceLineItems, payments, progressSnapshots,
  strategicPlans, swotItems, stakeholderInputs, missionVisionValues, goals, objectives, implementationItems, performanceMetrics, planSections,
  socReports, communityProfiles, riskAssessments, callVolumeData, deploymentAnalysis, staffingScenarios, apparatusInventory, stationAnalysis, complianceBenchmarks, socSections,
  type InsertClient, type Client,
  type InsertContact, type Contact,
  type InsertAssociate, type Associate,
  type InsertProject, type Project,
  type InsertProjectAssignment, type ProjectAssignment,
  type InsertAssociateInvoice, type AssociateInvoice,
  type InsertProjectUpdate, type ProjectUpdate,
  type InsertTask, type Task,
  type InsertTimeEntry, type TimeEntry,
  type InsertExpense, type Expense,
  type InsertInvoice, type Invoice,
  type InsertInvoiceLineItem, type InvoiceLineItem,
  type InsertPayment, type Payment,
  type InsertProgressSnapshot, type ProgressSnapshot,
  type InsertStrategicPlan, type StrategicPlan,
  type InsertSwotItem, type SwotItem,
  type InsertStakeholderInput, type StakeholderInput,
  type InsertMissionVisionValue, type MissionVisionValue,
  type InsertGoal, type Goal,
  type InsertObjective, type Objective,
  type InsertImplementationItem, type ImplementationItem,
  type InsertPerformanceMetric, type PerformanceMetric,
  type InsertPlanSection, type PlanSection,
  type InsertSocReport, type SocReport,
  type InsertCommunityProfile, type CommunityProfile,
  type InsertRiskAssessment, type RiskAssessment,
  type InsertCallVolumeData, type CallVolumeData,
  type InsertDeploymentAnalysis, type DeploymentAnalysis,
  type InsertStaffingScenario, type StaffingScenario,
  type InsertApparatusInventory, type ApparatusInventory,
  type InsertStationAnalysis, type StationAnalysis,
  type InsertComplianceBenchmark, type ComplianceBenchmark,
  type InsertSocSection, type SocSection,
  projectMilestones,
  type InsertProjectMilestone, type ProjectMilestone,
  contactEntries,
  type InsertContactEntry, type ContactEntry,
  intakePackages, intakeItems, intakeSubmissions, submissionFiles, intakeComments, intakeStatusHistory, notifications,
  type InsertIntakePackage, type IntakePackage,
  type InsertIntakeItem, type IntakeItem,
  type InsertIntakeSubmission, type IntakeSubmission,
  type InsertSubmissionFile, type SubmissionFile,
  type InsertIntakeComment, type IntakeComment,
  type InsertIntakeStatusHistory, type IntakeStatusHistory,
  type InsertNotification, type Notification,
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

  getProjectUpdates(projectId: number): Promise<ProjectUpdate[]>;
  createProjectUpdate(data: InsertProjectUpdate): Promise<ProjectUpdate>;
  deleteProjectUpdate(id: number): Promise<void>;

  getClientByPortalToken(token: string): Promise<Client | undefined>;
  getTodayPanel(): Promise<any>;
  getPortalData(clientId: number): Promise<any>;
  getDashboardStats(): Promise<any>;

  getTasks(): Promise<Task[]>;
  getTasksByProject(projectId: number): Promise<Task[]>;
  createTask(data: InsertTask): Promise<Task>;
  updateTask(id: number, data: Partial<InsertTask>): Promise<Task | undefined>;
  deleteTask(id: number): Promise<void>;

  getTimeEntries(): Promise<TimeEntry[]>;
  getTimeEntriesByProject(projectId: number): Promise<TimeEntry[]>;
  getTimeEntriesByAssociate(associateId: number): Promise<TimeEntry[]>;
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

  getProgressSnapshots(invoiceId: number): Promise<ProgressSnapshot[]>;
  getProgressSnapshotsByTask(taskId: number): Promise<ProgressSnapshot[]>;
  createProgressSnapshot(data: InsertProgressSnapshot): Promise<ProgressSnapshot>;
  deleteProgressSnapshotsByInvoice(invoiceId: number): Promise<void>;
  getInvoicesByClient(clientId: number): Promise<Invoice[]>;
  getInvoicesByProject(projectId: number): Promise<Invoice[]>;

  getDashboardStats(): Promise<any>;

  getStrategicPlanByProject(projectId: number): Promise<StrategicPlan | undefined>;
  createStrategicPlan(data: InsertStrategicPlan): Promise<StrategicPlan>;
  updateStrategicPlan(id: number, data: Partial<InsertStrategicPlan>): Promise<StrategicPlan | undefined>;
  getStrategicPlans(): Promise<StrategicPlan[]>;

  getSwotItems(planId: number): Promise<SwotItem[]>;
  createSwotItem(data: InsertSwotItem): Promise<SwotItem>;
  updateSwotItem(id: number, data: Partial<InsertSwotItem>): Promise<SwotItem | undefined>;
  deleteSwotItem(id: number): Promise<void>;

  getStakeholderInputs(planId: number): Promise<StakeholderInput[]>;
  createStakeholderInput(data: InsertStakeholderInput): Promise<StakeholderInput>;
  updateStakeholderInput(id: number, data: Partial<InsertStakeholderInput>): Promise<StakeholderInput | undefined>;
  deleteStakeholderInput(id: number): Promise<void>;

  getMissionVisionValues(planId: number): Promise<MissionVisionValue[]>;
  createMissionVisionValue(data: InsertMissionVisionValue): Promise<MissionVisionValue>;
  updateMissionVisionValue(id: number, data: Partial<InsertMissionVisionValue>): Promise<MissionVisionValue | undefined>;
  deleteMissionVisionValue(id: number): Promise<void>;

  getGoals(planId: number): Promise<Goal[]>;
  createGoal(data: InsertGoal): Promise<Goal>;
  updateGoal(id: number, data: Partial<InsertGoal>): Promise<Goal | undefined>;
  deleteGoal(id: number): Promise<void>;

  getObjectives(goalId: number): Promise<Objective[]>;
  getObjectivesByPlan(planId: number): Promise<Objective[]>;
  createObjective(data: InsertObjective): Promise<Objective>;
  updateObjective(id: number, data: Partial<InsertObjective>): Promise<Objective | undefined>;
  deleteObjective(id: number): Promise<void>;

  getImplementationItems(objectiveId: number): Promise<ImplementationItem[]>;
  getImplementationItemsByPlan(planId: number): Promise<ImplementationItem[]>;
  createImplementationItem(data: InsertImplementationItem): Promise<ImplementationItem>;
  updateImplementationItem(id: number, data: Partial<InsertImplementationItem>): Promise<ImplementationItem | undefined>;
  deleteImplementationItem(id: number): Promise<void>;

  getPerformanceMetrics(planId: number): Promise<PerformanceMetric[]>;
  createPerformanceMetric(data: InsertPerformanceMetric): Promise<PerformanceMetric>;
  updatePerformanceMetric(id: number, data: Partial<InsertPerformanceMetric>): Promise<PerformanceMetric | undefined>;
  deletePerformanceMetric(id: number): Promise<void>;

  getPlanSections(planId: number): Promise<PlanSection[]>;
  createPlanSection(data: InsertPlanSection): Promise<PlanSection>;
  updatePlanSection(id: number, data: Partial<InsertPlanSection>): Promise<PlanSection | undefined>;
  deletePlanSection(id: number): Promise<void>;

  getSocReportByProject(projectId: number): Promise<SocReport | undefined>;
  createSocReport(data: InsertSocReport): Promise<SocReport>;
  updateSocReport(id: number, data: Partial<InsertSocReport>): Promise<SocReport | undefined>;
  getSocReports(): Promise<SocReport[]>;

  getCommunityProfiles(socReportId: number): Promise<CommunityProfile[]>;
  createCommunityProfile(data: InsertCommunityProfile): Promise<CommunityProfile>;
  updateCommunityProfile(id: number, data: Partial<InsertCommunityProfile>): Promise<CommunityProfile | undefined>;
  deleteCommunityProfile(id: number): Promise<void>;

  getRiskAssessments(socReportId: number): Promise<RiskAssessment[]>;
  createRiskAssessment(data: InsertRiskAssessment): Promise<RiskAssessment>;
  updateRiskAssessment(id: number, data: Partial<InsertRiskAssessment>): Promise<RiskAssessment | undefined>;
  deleteRiskAssessment(id: number): Promise<void>;

  getCallVolumeData(socReportId: number): Promise<CallVolumeData[]>;
  createCallVolumeData(data: InsertCallVolumeData): Promise<CallVolumeData>;
  updateCallVolumeData(id: number, data: Partial<InsertCallVolumeData>): Promise<CallVolumeData | undefined>;
  deleteCallVolumeData(id: number): Promise<void>;

  getDeploymentAnalysis(socReportId: number): Promise<DeploymentAnalysis[]>;
  createDeploymentAnalysis(data: InsertDeploymentAnalysis): Promise<DeploymentAnalysis>;
  updateDeploymentAnalysis(id: number, data: Partial<InsertDeploymentAnalysis>): Promise<DeploymentAnalysis | undefined>;
  deleteDeploymentAnalysis(id: number): Promise<void>;

  getStaffingScenarios(socReportId: number): Promise<StaffingScenario[]>;
  createStaffingScenario(data: InsertStaffingScenario): Promise<StaffingScenario>;
  updateStaffingScenario(id: number, data: Partial<InsertStaffingScenario>): Promise<StaffingScenario | undefined>;
  deleteStaffingScenario(id: number): Promise<void>;

  getApparatusInventory(socReportId: number): Promise<ApparatusInventory[]>;
  createApparatusInventory(data: InsertApparatusInventory): Promise<ApparatusInventory>;
  updateApparatusInventory(id: number, data: Partial<InsertApparatusInventory>): Promise<ApparatusInventory | undefined>;
  deleteApparatusInventory(id: number): Promise<void>;

  getStationAnalysis(socReportId: number): Promise<StationAnalysis[]>;
  createStationAnalysis(data: InsertStationAnalysis): Promise<StationAnalysis>;
  updateStationAnalysis(id: number, data: Partial<InsertStationAnalysis>): Promise<StationAnalysis | undefined>;
  deleteStationAnalysis(id: number): Promise<void>;

  getComplianceBenchmarks(socReportId: number): Promise<ComplianceBenchmark[]>;
  createComplianceBenchmark(data: InsertComplianceBenchmark): Promise<ComplianceBenchmark>;
  updateComplianceBenchmark(id: number, data: Partial<InsertComplianceBenchmark>): Promise<ComplianceBenchmark | undefined>;
  deleteComplianceBenchmark(id: number): Promise<void>;

  getSocSections(socReportId: number): Promise<SocSection[]>;
  createSocSection(data: InsertSocSection): Promise<SocSection>;
  updateSocSection(id: number, data: Partial<InsertSocSection>): Promise<SocSection | undefined>;
  deleteSocSection(id: number): Promise<void>;

  getContactEntries(intakeItemId: number): Promise<ContactEntry[]>;
  createContactEntry(data: InsertContactEntry): Promise<ContactEntry>;
  updateContactEntry(id: number, data: Partial<InsertContactEntry>): Promise<ContactEntry | undefined>;
  deleteContactEntry(id: number): Promise<void>;

  getMilestones(projectId: number): Promise<ProjectMilestone[]>;
  createMilestone(data: InsertProjectMilestone): Promise<ProjectMilestone>;
  updateMilestone(id: number, data: Partial<InsertProjectMilestone>): Promise<ProjectMilestone | undefined>;
  deleteMilestone(id: number): Promise<void>;
  deleteMilestonesByProject(projectId: number): Promise<void>;

  getIntakePackages(projectId: number): Promise<IntakePackage[]>;
  createIntakePackage(data: InsertIntakePackage): Promise<IntakePackage>;
  updateIntakePackage(id: number, data: Partial<InsertIntakePackage>): Promise<IntakePackage | undefined>;
  deleteIntakePackage(id: number): Promise<void>;

  getIntakeItems(packageId: number): Promise<IntakeItem[]>;
  getIntakeItem(id: number): Promise<IntakeItem | undefined>;
  createIntakeItem(data: InsertIntakeItem): Promise<IntakeItem>;
  updateIntakeItem(id: number, data: Partial<InsertIntakeItem>): Promise<IntakeItem | undefined>;
  deleteIntakeItem(id: number): Promise<void>;

  getIntakeSubmissions(itemId: number): Promise<IntakeSubmission[]>;
  createIntakeSubmission(data: InsertIntakeSubmission): Promise<IntakeSubmission>;

  getSubmissionFiles(submissionId: number): Promise<SubmissionFile[]>;
  getSubmissionFile(id: number): Promise<SubmissionFile | undefined>;
  createSubmissionFile(data: InsertSubmissionFile): Promise<SubmissionFile>;

  getIntakeComments(itemId: number): Promise<IntakeComment[]>;
  createIntakeComment(data: InsertIntakeComment): Promise<IntakeComment>;

  createIntakeStatusHistory(data: InsertIntakeStatusHistory): Promise<IntakeStatusHistory>;
  getIntakeStatusHistory(itemId: number): Promise<IntakeStatusHistory[]>;

  getNotifications(userId: number): Promise<Notification[]>;
  createNotification(data: InsertNotification): Promise<Notification>;
  markNotificationRead(id: number): Promise<void>;
  getUnreadNotificationCount(userId: number): Promise<number>;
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
    const yearPrefix = new Date().getFullYear().toString().slice(-2);
    const pattern = `${yearPrefix}-%`;
    const existing = await db.select({ clientNumber: clients.clientNumber })
      .from(clients)
      .where(sql`${clients.clientNumber} LIKE ${pattern}`)
      .orderBy(desc(clients.clientNumber));
    let nextSeq = 1;
    if (existing.length > 0 && existing[0].clientNumber) {
      const parts = existing[0].clientNumber.split("-");
      if (parts.length === 2) {
        nextSeq = parseInt(parts[1], 10) + 1;
      }
    }
    const clientNumber = `${yearPrefix}-${String(nextSeq).padStart(3, "0")}`;
    const [client] = await db.insert(clients).values({ ...data, clientNumber }).returning();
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
    if (!data.projectNumber) {
      const year = new Date().getFullYear().toString().slice(-2);
      const existing = await db.select().from(projects);
      const yearProjects = existing.filter(p => p.projectNumber?.startsWith(year + "-"));
      const maxNum = yearProjects.reduce((max, p) => {
        const num = parseInt(p.projectNumber!.split("-")[1], 10);
        return num > max ? num : max;
      }, 0);
      data = { ...data, projectNumber: `${year}-${String(maxNum + 1).padStart(3, "0")}` };
    }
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

  async getTimeEntriesByAssociate(associateId: number): Promise<TimeEntry[]> {
    return db.select().from(timeEntries).where(eq(timeEntries.associateId, associateId)).orderBy(desc(timeEntries.date));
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

  async getProjectUpdates(projectId: number): Promise<ProjectUpdate[]> {
    return db.select().from(projectUpdates).where(eq(projectUpdates.projectId, projectId)).orderBy(desc(projectUpdates.createdAt));
  }

  async createProjectUpdate(data: InsertProjectUpdate): Promise<ProjectUpdate> {
    const [update] = await db.insert(projectUpdates).values(data).returning();
    return update;
  }

  async deleteProjectUpdate(id: number): Promise<void> {
    await db.delete(projectUpdates).where(eq(projectUpdates.id, id));
  }

  async getClientByPortalToken(token: string): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.portalToken, token));
    return client;
  }

  async getTodayPanel(): Promise<any> {
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];

    const allTasks = await db.select().from(tasks);
    const allProjects = await db.select().from(projects);
    const allInvoices = await db.select().from(invoices);
    const allAssocInvoices = await db.select().from(associateInvoices);
    const allAssignments = await db.select().from(projectAssignments);
    const allClients = await db.select().from(clients);
    const allTimeEntries = await db.select().from(timeEntries);

    const tasksDueToday = allTasks.filter(t => t.dueDate === todayStr && t.status !== "done");
    const tasksOverdue = allTasks.filter(t => t.dueDate && t.dueDate < todayStr && t.status !== "done");
    const tasksUpcoming = allTasks
      .filter(t => t.dueDate && t.dueDate > todayStr && t.dueDate <= this.addDays(todayStr, 7) && t.status !== "done")
      .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));

    const projectMap = Object.fromEntries(allProjects.map(p => [p.id, p]));
    const clientMap = Object.fromEntries(allClients.map(c => [c.id, c.name]));

    const enrichTask = (t: any) => ({
      ...t,
      projectName: projectMap[t.projectId]?.name || "Unknown",
      clientName: clientMap[projectMap[t.projectId]?.clientId || 0] || "Unknown",
    });

    const pendingApprovals = allAssocInvoices.filter(i => i.status === "pending");

    const activeProjects = allProjects.filter(p => p.status === "active");
    const assignedProjectIds = new Set(allAssignments.map(a => a.projectId));
    const staffingGaps = activeProjects.filter(p => !assignedProjectIds.has(p.id)).map(p => ({
      ...p,
      clientName: clientMap[p.clientId] || "Unknown",
    }));

    const overdueInvoices = allInvoices.filter(i =>
      (i.status === "sent" || i.status === "overdue") && i.dueDate && i.dueDate < todayStr
    );

    const projectsEndingSoon = activeProjects
      .filter(p => p.endDate && p.endDate >= todayStr && p.endDate <= this.addDays(todayStr, 14))
      .map(p => ({ ...p, clientName: clientMap[p.clientId] || "Unknown" }));

    let hoursToday = 0;
    for (const entry of allTimeEntries) {
      if (entry.date === todayStr) hoursToday += parseFloat(entry.duration || "0");
    }

    const alerts: Array<{ type: string; message: string; severity: string }> = [];
    if (tasksOverdue.length > 0) alerts.push({ type: "tasks", message: `${tasksOverdue.length} overdue task${tasksOverdue.length > 1 ? "s" : ""}`, severity: "high" });
    if (overdueInvoices.length > 0) alerts.push({ type: "invoices", message: `${overdueInvoices.length} overdue invoice${overdueInvoices.length > 1 ? "s" : ""}`, severity: "high" });
    if (staffingGaps.length > 0) alerts.push({ type: "staffing", message: `${staffingGaps.length} active project${staffingGaps.length > 1 ? "s" : ""} with no assigned associates`, severity: "medium" });
    if (pendingApprovals.length > 0) alerts.push({ type: "approvals", message: `${pendingApprovals.length} associate invoice${pendingApprovals.length > 1 ? "s" : ""} awaiting approval`, severity: "medium" });
    if (projectsEndingSoon.length > 0) alerts.push({ type: "projects", message: `${projectsEndingSoon.length} project${projectsEndingSoon.length > 1 ? "s" : ""} ending within 2 weeks`, severity: "low" });

    return {
      tasksDueToday: tasksDueToday.map(enrichTask),
      tasksOverdue: tasksOverdue.map(enrichTask),
      tasksUpcoming: tasksUpcoming.slice(0, 10).map(enrichTask),
      pendingApprovals,
      staffingGaps,
      overdueInvoices,
      projectsEndingSoon,
      hoursToday: Math.round(hoursToday * 100) / 100,
      alerts,
    };
  }

  private addDays(dateStr: string, days: number): string {
    const d = new Date(dateStr + "T00:00:00");
    d.setDate(d.getDate() + days);
    return d.toISOString().split("T")[0];
  }

  async getPortalData(clientId: number): Promise<any> {
    const client = await this.getClient(clientId);
    if (!client) return null;

    const clientProjects = await this.getProjectsByClient(clientId);
    const clientInvoices = await db.select().from(invoices).where(eq(invoices.clientId, clientId)).orderBy(desc(invoices.date));
    const clientContacts = await this.getContactsByClient(clientId);

    const invoiceIds = clientInvoices.map(i => i.id);
    let clientPayments: any[] = [];
    if (invoiceIds.length > 0) {
      const allPayments = await db.select().from(payments);
      clientPayments = allPayments.filter(p => invoiceIds.includes(p.invoiceId));
    }

    const totalInvoiced = clientInvoices.reduce((s, i) => s + parseFloat(i.total || "0"), 0);
    const totalPaid = clientPayments.reduce((s, p) => s + parseFloat(p.amount || "0"), 0);
    const outstanding = totalInvoiced - totalPaid;

    return {
      client: { id: client.id, name: client.name, contactName: client.contactName, website: client.website },
      projects: clientProjects.map(p => ({
        id: p.id, name: p.name, status: p.status, description: p.description,
        startDate: p.startDate, endDate: p.endDate,
      })),
      invoices: clientInvoices.map(i => ({
        id: i.id, invoiceNumber: i.invoiceNumber, date: i.date, dueDate: i.dueDate,
        status: i.status, total: i.total,
      })),
      payments: clientPayments.map(p => ({
        id: p.id, date: p.date, amount: p.amount, method: p.method,
      })),
      contacts: clientContacts,
      summary: { totalInvoiced, totalPaid, outstanding },
    };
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

    const allClients = await db.select().from(clients);
    const clientMap = Object.fromEntries(allClients.map(c => [c.id, c.name]));

    const activeProjectsList = activeProjects.map(p => ({
      id: p.id,
      name: p.name,
      clientName: clientMap[p.clientId] || "Unknown",
      clientId: p.clientId,
      status: p.status,
      contractType: p.contractType,
      budgetAmount: p.budgetAmount,
      hourlyRate: p.hourlyRate,
      monthlyBillingAmount: p.monthlyBillingAmount,
      startDate: p.startDate,
      endDate: p.endDate,
    }));

    return {
      activeProjectCount: activeProjects.length,
      activeProjects: activeProjectsList,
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
      totalClients: allClients.length,
    };
  }

  async getProgressSnapshots(invoiceId: number): Promise<ProgressSnapshot[]> {
    return db.select().from(progressSnapshots).where(eq(progressSnapshots.invoiceId, invoiceId));
  }

  async getProgressSnapshotsByTask(taskId: number): Promise<ProgressSnapshot[]> {
    return db.select().from(progressSnapshots).where(eq(progressSnapshots.taskId, taskId));
  }

  async createProgressSnapshot(data: InsertProgressSnapshot): Promise<ProgressSnapshot> {
    const [snapshot] = await db.insert(progressSnapshots).values(data).returning();
    return snapshot;
  }

  async deleteProgressSnapshotsByInvoice(invoiceId: number): Promise<void> {
    await db.delete(progressSnapshots).where(eq(progressSnapshots.invoiceId, invoiceId));
  }

  async getInvoicesByClient(clientId: number): Promise<Invoice[]> {
    return db.select().from(invoices).where(eq(invoices.clientId, clientId)).orderBy(desc(invoices.createdAt));
  }

  async getInvoicesByProject(projectId: number): Promise<Invoice[]> {
    return db.select().from(invoices).where(eq(invoices.projectId, projectId)).orderBy(desc(invoices.createdAt));
  }

  async getStrategicPlanByProject(projectId: number): Promise<StrategicPlan | undefined> {
    const [plan] = await db.select().from(strategicPlans).where(eq(strategicPlans.projectId, projectId));
    return plan;
  }
  async createStrategicPlan(data: InsertStrategicPlan): Promise<StrategicPlan> {
    const [plan] = await db.insert(strategicPlans).values(data).returning();
    return plan;
  }
  async updateStrategicPlan(id: number, data: Partial<InsertStrategicPlan>): Promise<StrategicPlan | undefined> {
    const [plan] = await db.update(strategicPlans).set(data).where(eq(strategicPlans.id, id)).returning();
    return plan;
  }
  async getStrategicPlans(): Promise<StrategicPlan[]> {
    return db.select().from(strategicPlans).orderBy(desc(strategicPlans.createdAt));
  }

  async getSwotItems(planId: number): Promise<SwotItem[]> {
    return db.select().from(swotItems).where(eq(swotItems.planId, planId)).orderBy(swotItems.sortOrder);
  }
  async createSwotItem(data: InsertSwotItem): Promise<SwotItem> {
    const [item] = await db.insert(swotItems).values(data).returning();
    return item;
  }
  async updateSwotItem(id: number, data: Partial<InsertSwotItem>): Promise<SwotItem | undefined> {
    const [item] = await db.update(swotItems).set(data).where(eq(swotItems.id, id)).returning();
    return item;
  }
  async deleteSwotItem(id: number): Promise<void> {
    await db.delete(swotItems).where(eq(swotItems.id, id));
  }

  async getStakeholderInputs(planId: number): Promise<StakeholderInput[]> {
    return db.select().from(stakeholderInputs).where(eq(stakeholderInputs.planId, planId));
  }
  async createStakeholderInput(data: InsertStakeholderInput): Promise<StakeholderInput> {
    const [item] = await db.insert(stakeholderInputs).values(data).returning();
    return item;
  }
  async updateStakeholderInput(id: number, data: Partial<InsertStakeholderInput>): Promise<StakeholderInput | undefined> {
    const [item] = await db.update(stakeholderInputs).set(data).where(eq(stakeholderInputs.id, id)).returning();
    return item;
  }
  async deleteStakeholderInput(id: number): Promise<void> {
    await db.delete(stakeholderInputs).where(eq(stakeholderInputs.id, id));
  }

  async getMissionVisionValues(planId: number): Promise<MissionVisionValue[]> {
    return db.select().from(missionVisionValues).where(eq(missionVisionValues.planId, planId));
  }
  async createMissionVisionValue(data: InsertMissionVisionValue): Promise<MissionVisionValue> {
    const [item] = await db.insert(missionVisionValues).values(data).returning();
    return item;
  }
  async updateMissionVisionValue(id: number, data: Partial<InsertMissionVisionValue>): Promise<MissionVisionValue | undefined> {
    const [item] = await db.update(missionVisionValues).set(data).where(eq(missionVisionValues.id, id)).returning();
    return item;
  }
  async deleteMissionVisionValue(id: number): Promise<void> {
    await db.delete(missionVisionValues).where(eq(missionVisionValues.id, id));
  }

  async getGoals(planId: number): Promise<Goal[]> {
    return db.select().from(goals).where(eq(goals.planId, planId)).orderBy(goals.sortOrder);
  }
  async createGoal(data: InsertGoal): Promise<Goal> {
    const [item] = await db.insert(goals).values(data).returning();
    return item;
  }
  async updateGoal(id: number, data: Partial<InsertGoal>): Promise<Goal | undefined> {
    const [item] = await db.update(goals).set(data).where(eq(goals.id, id)).returning();
    return item;
  }
  async deleteGoal(id: number): Promise<void> {
    const goalObjectives = await db.select().from(objectives).where(eq(objectives.goalId, id));
    for (const obj of goalObjectives) {
      await db.delete(implementationItems).where(eq(implementationItems.objectiveId, obj.id));
    }
    await db.delete(objectives).where(eq(objectives.goalId, id));
    await db.delete(goals).where(eq(goals.id, id));
  }

  async getObjectives(goalId: number): Promise<Objective[]> {
    return db.select().from(objectives).where(eq(objectives.goalId, goalId)).orderBy(objectives.sortOrder);
  }
  async getObjectivesByPlan(planId: number): Promise<Objective[]> {
    const planGoals = await this.getGoals(planId);
    const goalIds = planGoals.map(g => g.id);
    if (goalIds.length === 0) return [];
    const allObjectives = await db.select().from(objectives);
    return allObjectives.filter(o => goalIds.includes(o.goalId));
  }
  async createObjective(data: InsertObjective): Promise<Objective> {
    const [item] = await db.insert(objectives).values(data).returning();
    return item;
  }
  async updateObjective(id: number, data: Partial<InsertObjective>): Promise<Objective | undefined> {
    const [item] = await db.update(objectives).set(data).where(eq(objectives.id, id)).returning();
    return item;
  }
  async deleteObjective(id: number): Promise<void> {
    await db.delete(implementationItems).where(eq(implementationItems.objectiveId, id));
    await db.delete(objectives).where(eq(objectives.id, id));
  }

  async getImplementationItems(objectiveId: number): Promise<ImplementationItem[]> {
    return db.select().from(implementationItems).where(eq(implementationItems.objectiveId, objectiveId)).orderBy(implementationItems.sortOrder);
  }
  async getImplementationItemsByPlan(planId: number): Promise<ImplementationItem[]> {
    const planObjectives = await this.getObjectivesByPlan(planId);
    const objIds = planObjectives.map(o => o.id);
    if (objIds.length === 0) return [];
    const allItems = await db.select().from(implementationItems);
    return allItems.filter(i => objIds.includes(i.objectiveId));
  }
  async createImplementationItem(data: InsertImplementationItem): Promise<ImplementationItem> {
    const [item] = await db.insert(implementationItems).values(data).returning();
    return item;
  }
  async updateImplementationItem(id: number, data: Partial<InsertImplementationItem>): Promise<ImplementationItem | undefined> {
    const [item] = await db.update(implementationItems).set(data).where(eq(implementationItems.id, id)).returning();
    return item;
  }
  async deleteImplementationItem(id: number): Promise<void> {
    await db.delete(implementationItems).where(eq(implementationItems.id, id));
  }

  async getPerformanceMetrics(planId: number): Promise<PerformanceMetric[]> {
    return db.select().from(performanceMetrics).where(eq(performanceMetrics.planId, planId));
  }
  async createPerformanceMetric(data: InsertPerformanceMetric): Promise<PerformanceMetric> {
    const [item] = await db.insert(performanceMetrics).values(data).returning();
    return item;
  }
  async updatePerformanceMetric(id: number, data: Partial<InsertPerformanceMetric>): Promise<PerformanceMetric | undefined> {
    const [item] = await db.update(performanceMetrics).set(data).where(eq(performanceMetrics.id, id)).returning();
    return item;
  }
  async deletePerformanceMetric(id: number): Promise<void> {
    await db.delete(performanceMetrics).where(eq(performanceMetrics.id, id));
  }

  async getPlanSections(planId: number): Promise<PlanSection[]> {
    return db.select().from(planSections).where(eq(planSections.planId, planId)).orderBy(planSections.sortOrder);
  }
  async createPlanSection(data: InsertPlanSection): Promise<PlanSection> {
    const [item] = await db.insert(planSections).values(data).returning();
    return item;
  }
  async updatePlanSection(id: number, data: Partial<InsertPlanSection>): Promise<PlanSection | undefined> {
    const [item] = await db.update(planSections).set(data).where(eq(planSections.id, id)).returning();
    return item;
  }
  async deletePlanSection(id: number): Promise<void> {
    await db.delete(planSections).where(eq(planSections.id, id));
  }

  async getSocReportByProject(projectId: number): Promise<SocReport | undefined> {
    const [report] = await db.select().from(socReports).where(eq(socReports.projectId, projectId));
    return report;
  }
  async createSocReport(data: InsertSocReport): Promise<SocReport> {
    const [report] = await db.insert(socReports).values(data).returning();
    return report;
  }
  async updateSocReport(id: number, data: Partial<InsertSocReport>): Promise<SocReport | undefined> {
    const [report] = await db.update(socReports).set(data).where(eq(socReports.id, id)).returning();
    return report;
  }
  async getSocReports(): Promise<SocReport[]> {
    return db.select().from(socReports).orderBy(desc(socReports.createdAt));
  }

  async getCommunityProfiles(socReportId: number): Promise<CommunityProfile[]> {
    return db.select().from(communityProfiles).where(eq(communityProfiles.socReportId, socReportId));
  }
  async createCommunityProfile(data: InsertCommunityProfile): Promise<CommunityProfile> {
    const [item] = await db.insert(communityProfiles).values(data).returning();
    return item;
  }
  async updateCommunityProfile(id: number, data: Partial<InsertCommunityProfile>): Promise<CommunityProfile | undefined> {
    const [item] = await db.update(communityProfiles).set(data).where(eq(communityProfiles.id, id)).returning();
    return item;
  }
  async deleteCommunityProfile(id: number): Promise<void> {
    await db.delete(communityProfiles).where(eq(communityProfiles.id, id));
  }

  async getRiskAssessments(socReportId: number): Promise<RiskAssessment[]> {
    return db.select().from(riskAssessments).where(eq(riskAssessments.socReportId, socReportId));
  }
  async createRiskAssessment(data: InsertRiskAssessment): Promise<RiskAssessment> {
    const [item] = await db.insert(riskAssessments).values(data).returning();
    return item;
  }
  async updateRiskAssessment(id: number, data: Partial<InsertRiskAssessment>): Promise<RiskAssessment | undefined> {
    const [item] = await db.update(riskAssessments).set(data).where(eq(riskAssessments.id, id)).returning();
    return item;
  }
  async deleteRiskAssessment(id: number): Promise<void> {
    await db.delete(riskAssessments).where(eq(riskAssessments.id, id));
  }

  async getCallVolumeData(socReportId: number): Promise<CallVolumeData[]> {
    return db.select().from(callVolumeData).where(eq(callVolumeData.socReportId, socReportId));
  }
  async createCallVolumeData(data: InsertCallVolumeData): Promise<CallVolumeData> {
    const [item] = await db.insert(callVolumeData).values(data).returning();
    return item;
  }
  async updateCallVolumeData(id: number, data: Partial<InsertCallVolumeData>): Promise<CallVolumeData | undefined> {
    const [item] = await db.update(callVolumeData).set(data).where(eq(callVolumeData.id, id)).returning();
    return item;
  }
  async deleteCallVolumeData(id: number): Promise<void> {
    await db.delete(callVolumeData).where(eq(callVolumeData.id, id));
  }

  async getDeploymentAnalysis(socReportId: number): Promise<DeploymentAnalysis[]> {
    return db.select().from(deploymentAnalysis).where(eq(deploymentAnalysis.socReportId, socReportId));
  }
  async createDeploymentAnalysis(data: InsertDeploymentAnalysis): Promise<DeploymentAnalysis> {
    const [item] = await db.insert(deploymentAnalysis).values(data).returning();
    return item;
  }
  async updateDeploymentAnalysis(id: number, data: Partial<InsertDeploymentAnalysis>): Promise<DeploymentAnalysis | undefined> {
    const [item] = await db.update(deploymentAnalysis).set(data).where(eq(deploymentAnalysis.id, id)).returning();
    return item;
  }
  async deleteDeploymentAnalysis(id: number): Promise<void> {
    await db.delete(deploymentAnalysis).where(eq(deploymentAnalysis.id, id));
  }

  async getStaffingScenarios(socReportId: number): Promise<StaffingScenario[]> {
    return db.select().from(staffingScenarios).where(eq(staffingScenarios.socReportId, socReportId));
  }
  async createStaffingScenario(data: InsertStaffingScenario): Promise<StaffingScenario> {
    const [item] = await db.insert(staffingScenarios).values(data).returning();
    return item;
  }
  async updateStaffingScenario(id: number, data: Partial<InsertStaffingScenario>): Promise<StaffingScenario | undefined> {
    const [item] = await db.update(staffingScenarios).set(data).where(eq(staffingScenarios.id, id)).returning();
    return item;
  }
  async deleteStaffingScenario(id: number): Promise<void> {
    await db.delete(staffingScenarios).where(eq(staffingScenarios.id, id));
  }

  async getApparatusInventory(socReportId: number): Promise<ApparatusInventory[]> {
    return db.select().from(apparatusInventory).where(eq(apparatusInventory.socReportId, socReportId));
  }
  async createApparatusInventory(data: InsertApparatusInventory): Promise<ApparatusInventory> {
    const [item] = await db.insert(apparatusInventory).values(data).returning();
    return item;
  }
  async updateApparatusInventory(id: number, data: Partial<InsertApparatusInventory>): Promise<ApparatusInventory | undefined> {
    const [item] = await db.update(apparatusInventory).set(data).where(eq(apparatusInventory.id, id)).returning();
    return item;
  }
  async deleteApparatusInventory(id: number): Promise<void> {
    await db.delete(apparatusInventory).where(eq(apparatusInventory.id, id));
  }

  async getStationAnalysis(socReportId: number): Promise<StationAnalysis[]> {
    return db.select().from(stationAnalysis).where(eq(stationAnalysis.socReportId, socReportId));
  }
  async createStationAnalysis(data: InsertStationAnalysis): Promise<StationAnalysis> {
    const [item] = await db.insert(stationAnalysis).values(data).returning();
    return item;
  }
  async updateStationAnalysis(id: number, data: Partial<InsertStationAnalysis>): Promise<StationAnalysis | undefined> {
    const [item] = await db.update(stationAnalysis).set(data).where(eq(stationAnalysis.id, id)).returning();
    return item;
  }
  async deleteStationAnalysis(id: number): Promise<void> {
    await db.delete(stationAnalysis).where(eq(stationAnalysis.id, id));
  }

  async getComplianceBenchmarks(socReportId: number): Promise<ComplianceBenchmark[]> {
    return db.select().from(complianceBenchmarks).where(eq(complianceBenchmarks.socReportId, socReportId));
  }
  async createComplianceBenchmark(data: InsertComplianceBenchmark): Promise<ComplianceBenchmark> {
    const [item] = await db.insert(complianceBenchmarks).values(data).returning();
    return item;
  }
  async updateComplianceBenchmark(id: number, data: Partial<InsertComplianceBenchmark>): Promise<ComplianceBenchmark | undefined> {
    const [item] = await db.update(complianceBenchmarks).set(data).where(eq(complianceBenchmarks.id, id)).returning();
    return item;
  }
  async deleteComplianceBenchmark(id: number): Promise<void> {
    await db.delete(complianceBenchmarks).where(eq(complianceBenchmarks.id, id));
  }

  async getSocSections(socReportId: number): Promise<SocSection[]> {
    return db.select().from(socSections).where(eq(socSections.socReportId, socReportId)).orderBy(socSections.sortOrder);
  }
  async createSocSection(data: InsertSocSection): Promise<SocSection> {
    const [item] = await db.insert(socSections).values(data).returning();
    return item;
  }
  async updateSocSection(id: number, data: Partial<InsertSocSection>): Promise<SocSection | undefined> {
    const [item] = await db.update(socSections).set(data).where(eq(socSections.id, id)).returning();
    return item;
  }
  async deleteSocSection(id: number): Promise<void> {
    await db.delete(socSections).where(eq(socSections.id, id));
  }

  async getContactEntries(intakeItemId: number): Promise<ContactEntry[]> {
    return db.select().from(contactEntries).where(eq(contactEntries.intakeItemId, intakeItemId)).orderBy(contactEntries.sortOrder);
  }
  async createContactEntry(data: InsertContactEntry): Promise<ContactEntry> {
    const [item] = await db.insert(contactEntries).values(data).returning();
    return item;
  }
  async updateContactEntry(id: number, data: Partial<InsertContactEntry>): Promise<ContactEntry | undefined> {
    const [item] = await db.update(contactEntries).set(data).where(eq(contactEntries.id, id)).returning();
    return item;
  }
  async deleteContactEntry(id: number): Promise<void> {
    await db.delete(contactEntries).where(eq(contactEntries.id, id));
  }

  async getMilestones(projectId: number): Promise<ProjectMilestone[]> {
    return db.select().from(projectMilestones).where(eq(projectMilestones.projectId, projectId)).orderBy(projectMilestones.sortOrder);
  }
  async createMilestone(data: InsertProjectMilestone): Promise<ProjectMilestone> {
    const [item] = await db.insert(projectMilestones).values(data).returning();
    return item;
  }
  async updateMilestone(id: number, data: Partial<InsertProjectMilestone>): Promise<ProjectMilestone | undefined> {
    const [item] = await db.update(projectMilestones).set(data).where(eq(projectMilestones.id, id)).returning();
    return item;
  }
  async deleteMilestone(id: number): Promise<void> {
    await db.delete(projectMilestones).where(eq(projectMilestones.id, id));
  }
  async deleteMilestonesByProject(projectId: number): Promise<void> {
    await db.delete(projectMilestones).where(eq(projectMilestones.projectId, projectId));
  }

  async getIntakePackages(projectId: number): Promise<IntakePackage[]> {
    return db.select().from(intakePackages).where(eq(intakePackages.projectId, projectId)).orderBy(intakePackages.sortOrder);
  }
  async createIntakePackage(data: InsertIntakePackage): Promise<IntakePackage> {
    const [item] = await db.insert(intakePackages).values(data).returning();
    return item;
  }
  async updateIntakePackage(id: number, data: Partial<InsertIntakePackage>): Promise<IntakePackage | undefined> {
    const [item] = await db.update(intakePackages).set(data).where(eq(intakePackages.id, id)).returning();
    return item;
  }
  async deleteIntakePackage(id: number): Promise<void> {
    const items = await db.select().from(intakeItems).where(eq(intakeItems.packageId, id));
    for (const item of items) {
      await db.delete(intakeComments).where(eq(intakeComments.intakeItemId, item.id));
      await db.delete(intakeStatusHistory).where(eq(intakeStatusHistory.intakeItemId, item.id));
      const subs = await db.select().from(intakeSubmissions).where(eq(intakeSubmissions.intakeItemId, item.id));
      for (const sub of subs) {
        await db.delete(submissionFiles).where(eq(submissionFiles.submissionId, sub.id));
      }
      await db.delete(intakeSubmissions).where(eq(intakeSubmissions.intakeItemId, item.id));
    }
    await db.delete(intakeItems).where(eq(intakeItems.packageId, id));
    await db.delete(intakePackages).where(eq(intakePackages.id, id));
  }

  async getIntakeItems(packageId: number): Promise<IntakeItem[]> {
    return db.select().from(intakeItems).where(eq(intakeItems.packageId, packageId)).orderBy(intakeItems.sortOrder);
  }
  async getIntakeItem(id: number): Promise<IntakeItem | undefined> {
    const [item] = await db.select().from(intakeItems).where(eq(intakeItems.id, id));
    return item;
  }
  async createIntakeItem(data: InsertIntakeItem): Promise<IntakeItem> {
    const [item] = await db.insert(intakeItems).values(data).returning();
    return item;
  }
  async updateIntakeItem(id: number, data: Partial<InsertIntakeItem>): Promise<IntakeItem | undefined> {
    const [item] = await db.update(intakeItems).set({ ...data, updatedAt: new Date() }).where(eq(intakeItems.id, id)).returning();
    return item;
  }
  async deleteIntakeItem(id: number): Promise<void> {
    await db.delete(intakeComments).where(eq(intakeComments.intakeItemId, id));
    await db.delete(intakeStatusHistory).where(eq(intakeStatusHistory.intakeItemId, id));
    const subs = await db.select().from(intakeSubmissions).where(eq(intakeSubmissions.intakeItemId, id));
    for (const sub of subs) {
      await db.delete(submissionFiles).where(eq(submissionFiles.submissionId, sub.id));
    }
    await db.delete(intakeSubmissions).where(eq(intakeSubmissions.intakeItemId, id));
    await db.delete(intakeItems).where(eq(intakeItems.id, id));
  }

  async getIntakeSubmissions(itemId: number): Promise<IntakeSubmission[]> {
    return db.select().from(intakeSubmissions).where(eq(intakeSubmissions.intakeItemId, itemId)).orderBy(desc(intakeSubmissions.submittedAt));
  }
  async createIntakeSubmission(data: InsertIntakeSubmission): Promise<IntakeSubmission> {
    const [item] = await db.insert(intakeSubmissions).values(data).returning();
    return item;
  }

  async getSubmissionFiles(submissionId: number): Promise<SubmissionFile[]> {
    return db.select().from(submissionFiles).where(eq(submissionFiles.submissionId, submissionId));
  }
  async getSubmissionFile(id: number): Promise<SubmissionFile | undefined> {
    const [file] = await db.select().from(submissionFiles).where(eq(submissionFiles.id, id));
    return file;
  }
  async createSubmissionFile(data: InsertSubmissionFile): Promise<SubmissionFile> {
    const [item] = await db.insert(submissionFiles).values(data).returning();
    return item;
  }

  async getIntakeComments(itemId: number): Promise<IntakeComment[]> {
    return db.select().from(intakeComments).where(eq(intakeComments.intakeItemId, itemId)).orderBy(desc(intakeComments.createdAt));
  }
  async createIntakeComment(data: InsertIntakeComment): Promise<IntakeComment> {
    const [item] = await db.insert(intakeComments).values(data).returning();
    return item;
  }

  async createIntakeStatusHistory(data: InsertIntakeStatusHistory): Promise<IntakeStatusHistory> {
    const [item] = await db.insert(intakeStatusHistory).values(data).returning();
    return item;
  }
  async getIntakeStatusHistory(itemId: number): Promise<IntakeStatusHistory[]> {
    return db.select().from(intakeStatusHistory).where(eq(intakeStatusHistory.intakeItemId, itemId)).orderBy(desc(intakeStatusHistory.changedAt));
  }

  async getNotifications(userId: number): Promise<Notification[]> {
    return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt));
  }
  async createNotification(data: InsertNotification): Promise<Notification> {
    const [item] = await db.insert(notifications).values(data).returning();
    return item;
  }
  async markNotificationRead(id: number): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
  }
  async getUnreadNotificationCount(userId: number): Promise<number> {
    const result = await db.select().from(notifications).where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return result.length;
  }
}

export const storage = new DatabaseStorage();
