import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  integer,
  boolean,
  decimal,
  timestamp,
  date,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const entityEnum = ["SPS", "MJPSA"] as const;
export type Entity = (typeof entityEnum)[number];

export const users = pgTable("users", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  associateId: integer("associate_id"),
  role: text("role").default("associate"),
  email: text("email"),
});

export const billingMethodEnum = ["fixed", "time_materials", "percentage_progress"] as const;
export type BillingMethod = (typeof billingMethodEnum)[number];

export const clients = pgTable("clients", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  clientNumber: text("client_number"),
  name: text("name").notNull(),
  contactName: text("contact_name"),
  contactTitle: text("contact_title"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  address: text("address"),
  website: text("website"),
  logoUrl: text("logo_url"),
  notes: text("notes"),
  contractStatus: text("contract_status").default("prospect"),
  billingTerms: text("billing_terms"),
  billingMethod: text("billing_method").default("fixed"),
  portalToken: text("portal_token"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const contacts = pgTable("contacts", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  clientId: integer("client_id").notNull(),
  name: text("name").notNull(),
  title: text("title"),
  email: text("email"),
  phone: text("phone"),
  isPrimary: boolean("is_primary").default(false),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const associates = pgTable("associates", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  company: text("company"),
  role: text("role").notNull(),
  email: text("email"),
  phone: text("phone"),
  address: text("address"),
  bio: text("bio"),
  imageUrl: text("image_url"),
  entity: text("entity").default("SPS"),
  status: text("status").default("active"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const projectTypeEnum = ["strategic_plan", "standards_of_cover", "community_risk_assessment", "fire_department_assessment", "other"] as const;
export type ProjectType = (typeof projectTypeEnum)[number];

export const projects = pgTable("projects", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  projectNumber: text("project_number"),
  projectType: text("project_type").default("other"),
  clientId: integer("client_id").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  status: text("status").default("pipeline"),
  contractType: text("contract_type").default("hourly"),
  billingMethod: text("billing_method").default("fixed"),
  budgetAmount: decimal("budget_amount", { precision: 12, scale: 2 }),
  hourlyRate: decimal("hourly_rate", { precision: 8, scale: 2 }),
  monthlyBillingAmount: decimal("monthly_billing_amount", { precision: 12, scale: 2 }),
  startDate: date("start_date"),
  endDate: date("end_date"),
  tags: text("tags"),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const projectAssignments = pgTable("project_assignments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  projectId: integer("project_id").notNull(),
  associateId: integer("associate_id").notNull(),
  role: text("role"),
  hourlyRate: decimal("hourly_rate", { precision: 8, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const associateInvoices = pgTable("associate_invoices", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  associateId: integer("associate_id").notNull(),
  projectId: integer("project_id"),
  invoiceNumber: text("invoice_number"),
  date: date("date").notNull(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  description: text("description"),
  status: text("status").default("pending"),
  paidDate: date("paid_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const projectUpdates = pgTable("project_updates", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  projectId: integer("project_id").notNull(),
  content: text("content").notNull(),
  author: text("author"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  projectId: integer("project_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").default("todo"),
  priority: text("priority").default("medium"),
  dueDate: date("due_date"),
  assignedEntity: text("assigned_entity").default("SPS"),
  taskBudget: decimal("task_budget", { precision: 12, scale: 2 }),
  percentComplete: decimal("percent_complete", { precision: 5, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const timeEntries = pgTable("time_entries", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  projectId: integer("project_id").notNull(),
  taskId: integer("task_id"),
  associateId: integer("associate_id"),
  date: date("date").notNull(),
  duration: decimal("duration", { precision: 6, scale: 2 }).notNull(),
  description: text("description"),
  billable: boolean("billable").default(true),
  rate: decimal("rate", { precision: 8, scale: 2 }),
  performedByEntity: text("performed_by_entity").default("SPS"),
  invoiced: boolean("invoiced").default(false),
  invoiceId: integer("invoice_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const expenses = pgTable("expenses", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  projectId: integer("project_id").notNull(),
  date: date("date").notNull(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  vendor: text("vendor"),
  category: text("category"),
  description: text("description"),
  reimbursable: boolean("reimbursable").default(false),
  paidByEntity: text("paid_by_entity").default("SPS"),
  invoiced: boolean("invoiced").default(false),
  invoiceId: integer("invoice_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const invoices = pgTable("invoices", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  type: text("type").notNull(),
  clientId: integer("client_id"),
  projectId: integer("project_id"),
  date: date("date").notNull(),
  dueDate: date("due_date"),
  status: text("status").default("draft"),
  subtotal: decimal("subtotal", { precision: 12, scale: 2 }).default("0"),
  tax: decimal("tax", { precision: 12, scale: 2 }).default("0"),
  total: decimal("total", { precision: 12, scale: 2 }).default("0"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const invoiceLineItems = pgTable("invoice_line_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  invoiceId: integer("invoice_id").notNull(),
  description: text("description").notNull(),
  quantity: decimal("quantity", { precision: 8, scale: 2 }).default("1"),
  rate: decimal("rate", { precision: 8, scale: 2 }).default("0"),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  timeEntryId: integer("time_entry_id"),
  expenseId: integer("expense_id"),
});

export const payments = pgTable("payments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  invoiceId: integer("invoice_id").notNull(),
  date: date("date").notNull(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  method: text("method"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const progressSnapshots = pgTable("progress_snapshots", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  invoiceId: integer("invoice_id").notNull(),
  taskId: integer("task_id").notNull(),
  taskTitle: text("task_title").notNull(),
  taskBudget: decimal("task_budget", { precision: 12, scale: 2 }).notNull(),
  percentComplete: decimal("percent_complete", { precision: 5, scale: 2 }).notNull(),
  earnedToDate: decimal("earned_to_date", { precision: 12, scale: 2 }).notNull(),
  previouslyBilled: decimal("previously_billed", { precision: 12, scale: 2 }).notNull(),
  amountDue: decimal("amount_due", { precision: 12, scale: 2 }).notNull(),
  remainingBalance: decimal("remaining_balance", { precision: 12, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertClientSchema = createInsertSchema(clients).omit({ id: true, createdAt: true });
export const insertContactSchema = createInsertSchema(contacts).omit({ id: true, createdAt: true });
export const insertAssociateSchema = createInsertSchema(associates).omit({ id: true, createdAt: true });
export const insertProjectSchema = createInsertSchema(projects).omit({ id: true, createdAt: true });
export const insertProjectAssignmentSchema = createInsertSchema(projectAssignments).omit({ id: true, createdAt: true });
export const insertAssociateInvoiceSchema = createInsertSchema(associateInvoices).omit({ id: true, createdAt: true });
export const insertProjectUpdateSchema = createInsertSchema(projectUpdates).omit({ id: true, createdAt: true });
export const insertTaskSchema = createInsertSchema(tasks).omit({ id: true, createdAt: true });
export const insertTimeEntrySchema = createInsertSchema(timeEntries).omit({ id: true, createdAt: true });
export const insertExpenseSchema = createInsertSchema(expenses).omit({ id: true, createdAt: true });
export const insertInvoiceSchema = createInsertSchema(invoices).omit({ id: true, createdAt: true });
export const insertInvoiceLineItemSchema = createInsertSchema(invoiceLineItems).omit({ id: true });
export const insertPaymentSchema = createInsertSchema(payments).omit({ id: true, createdAt: true });
export const insertProgressSnapshotSchema = createInsertSchema(progressSnapshots).omit({ id: true, createdAt: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertClient = z.infer<typeof insertClientSchema>;
export type Client = typeof clients.$inferSelect;
export type InsertContact = z.infer<typeof insertContactSchema>;
export type Contact = typeof contacts.$inferSelect;
export type InsertAssociate = z.infer<typeof insertAssociateSchema>;
export type Associate = typeof associates.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;
export type InsertProjectAssignment = z.infer<typeof insertProjectAssignmentSchema>;
export type ProjectAssignment = typeof projectAssignments.$inferSelect;
export type InsertAssociateInvoice = z.infer<typeof insertAssociateInvoiceSchema>;
export type AssociateInvoice = typeof associateInvoices.$inferSelect;
export type InsertProjectUpdate = z.infer<typeof insertProjectUpdateSchema>;
export type ProjectUpdate = typeof projectUpdates.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertTimeEntry = z.infer<typeof insertTimeEntrySchema>;
export type TimeEntry = typeof timeEntries.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type Expense = typeof expenses.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoiceLineItem = z.infer<typeof insertInvoiceLineItemSchema>;
export type InvoiceLineItem = typeof invoiceLineItems.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof payments.$inferSelect;
export type InsertProgressSnapshot = z.infer<typeof insertProgressSnapshotSchema>;
export type ProgressSnapshot = typeof progressSnapshots.$inferSelect;

// ==================== Strategic Planning Module ====================

export const strategicPlans = pgTable("strategic_plans", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  projectId: integer("project_id").notNull(),
  clientId: integer("client_id").notNull(),
  title: text("title"),
  status: text("status").default("draft"),
  version: integer("version").default(1),
  createdAt: timestamp("created_at").defaultNow(),
});

export const swotItems = pgTable("swot_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  planId: integer("plan_id").notNull(),
  type: text("type").notNull(),
  content: text("content").notNull(),
  category: text("category"),
  sortOrder: integer("sort_order").default(0),
});

export const stakeholderInputs = pgTable("stakeholder_inputs", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  planId: integer("plan_id").notNull(),
  name: text("name").notNull(),
  role: text("role"),
  category: text("category"),
  inputText: text("input_text"),
  priority: text("priority").default("medium"),
});

export const missionVisionValues = pgTable("mission_vision_values", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  planId: integer("plan_id").notNull(),
  type: text("type").notNull(),
  content: text("content").notNull(),
  version: integer("version").default(1),
});

export const goals = pgTable("goals", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  planId: integer("plan_id").notNull(),
  parentGoalId: integer("parent_goal_id"),
  title: text("title").notNull(),
  description: text("description"),
  timeframe: text("timeframe"),
  responsibleParty: text("responsible_party"),
  sortOrder: integer("sort_order").default(0),
});

export const objectives = pgTable("objectives", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  goalId: integer("goal_id").notNull(),
  title: text("title").notNull(),
  measures: text("measures"),
  target: text("target"),
  timeline: text("timeline"),
  sortOrder: integer("sort_order").default(0),
});

export const implementationItems = pgTable("implementation_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  objectiveId: integer("objective_id").notNull(),
  action: text("action").notNull(),
  timeline: text("timeline"),
  responsibleParty: text("responsible_party"),
  costEstimate: decimal("cost_estimate", { precision: 12, scale: 2 }),
  status: text("status").default("not_started"),
  sortOrder: integer("sort_order").default(0),
});

export const performanceMetrics = pgTable("performance_metrics", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  planId: integer("plan_id").notNull(),
  name: text("name").notNull(),
  target: text("target"),
  current: text("current"),
  unit: text("unit"),
  category: text("category"),
});

export const planSections = pgTable("plan_sections", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  planId: integer("plan_id").notNull(),
  sectionType: text("section_type"),
  title: text("title").notNull(),
  content: text("content"),
  sortOrder: integer("sort_order").default(0),
});

// ==================== Project Milestones ====================

export const projectMilestones = pgTable("project_milestones", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  projectId: integer("project_id").notNull(),
  phase: text("phase").notNull(),
  title: text("title").notNull(),
  offsetDays: integer("offset_days"),
  dueDate: date("due_date"),
  completedDate: date("completed_date"),
  status: text("status").default("not_started"),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// ==================== Standards of Cover Module ====================

export const socReports = pgTable("soc_reports", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  projectId: integer("project_id").notNull(),
  clientId: integer("client_id").notNull(),
  title: text("title"),
  status: text("status").default("draft"),
  version: integer("version").default(1),
  createdAt: timestamp("created_at").defaultNow(),
});

export const communityProfiles = pgTable("community_profiles", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  socReportId: integer("soc_report_id").notNull(),
  category: text("category"),
  label: text("label").notNull(),
  value: text("value"),
  year: integer("year"),
  projectedGrowth: text("projected_growth"),
  notes: text("notes"),
});

export const riskAssessments = pgTable("risk_assessments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  socReportId: integer("soc_report_id").notNull(),
  hazardType: text("hazard_type").notNull(),
  probability: text("probability"),
  impact: text("impact"),
  riskLevel: text("risk_level"),
  mitigation: text("mitigation"),
  notes: text("notes"),
});

export const callVolumeData = pgTable("call_volume_data", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  socReportId: integer("soc_report_id").notNull(),
  year: integer("year").notNull(),
  callType: text("call_type"),
  count: integer("count"),
  trend: text("trend"),
  notes: text("notes"),
});

export const deploymentAnalysis = pgTable("deployment_analysis", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  socReportId: integer("soc_report_id").notNull(),
  zone: text("zone").notNull(),
  benchmark: text("benchmark"),
  actual: text("actual"),
  compliancePercent: decimal("compliance_percent", { precision: 5, scale: 2 }),
  notes: text("notes"),
});

export const staffingScenarios = pgTable("staffing_scenarios", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  socReportId: integer("soc_report_id").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  headcount: integer("headcount"),
  annualCost: decimal("annual_cost", { precision: 12, scale: 2 }),
  isBaseline: boolean("is_baseline").default(false),
  notes: text("notes"),
});

export const apparatusInventory = pgTable("apparatus_inventory", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  socReportId: integer("soc_report_id").notNull(),
  type: text("type").notNull(),
  unitId: text("unit_id"),
  year: integer("year"),
  condition: text("condition"),
  replacementCost: decimal("replacement_cost", { precision: 12, scale: 2 }),
  replacementYear: integer("replacement_year"),
  notes: text("notes"),
});

export const stationAnalysis = pgTable("station_analysis", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  socReportId: integer("soc_report_id").notNull(),
  name: text("name").notNull(),
  address: text("address"),
  coverageArea: text("coverage_area"),
  responseTimeAvg: text("response_time_avg"),
  notes: text("notes"),
});

export const complianceBenchmarks = pgTable("compliance_benchmarks", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  socReportId: integer("soc_report_id").notNull(),
  standard: text("standard").notNull(),
  requirement: text("requirement"),
  current: text("current"),
  gap: text("gap"),
  recommendation: text("recommendation"),
});

export const socSections = pgTable("soc_sections", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  socReportId: integer("soc_report_id").notNull(),
  sectionType: text("section_type"),
  title: text("title").notNull(),
  content: text("content"),
  sortOrder: integer("sort_order").default(0),
});

// ==================== Client Data Collection Module ====================

export const intakePackages = pgTable("intake_packages", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  projectId: integer("project_id").notNull(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").default(0),
  isDefault: boolean("is_default").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const intakeItems = pgTable("intake_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  packageId: integer("package_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  required: boolean("required").default(true),
  dueDate: date("due_date"),
  assignedInternalUserId: integer("assigned_internal_user_id"),
  assignedClientUserId: integer("assigned_client_user_id"),
  status: text("status").default("Not Sent"),
  itemType: text("item_type").default("file_upload"),
  templateUrl: text("template_url"),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const contactEntries = pgTable("contact_entries", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  intakeItemId: integer("intake_item_id").notNull(),
  name: text("name").notNull(),
  agency: text("agency"),
  titleRank: text("title_rank"),
  email: text("email"),
  officePhone: text("office_phone"),
  cellPhone: text("cell_phone"),
  needsDropbox: boolean("needs_dropbox").default(false),
  contactType: text("contact_type").default("client"),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const intakeSubmissions = pgTable("intake_submissions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  intakeItemId: integer("intake_item_id").notNull(),
  submittedByUserId: integer("submitted_by_user_id").notNull(),
  submittedAt: timestamp("submitted_at").defaultNow(),
  status: text("status").default("Submitted"),
  notes: text("notes"),
});

export const submissionFiles = pgTable("submission_files", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  submissionId: integer("submission_id").notNull(),
  storageProvider: text("storage_provider").notNull().default("disk"),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type"),
  fileSize: integer("file_size").notNull(),
  checksumSha256: text("checksum_sha256").notNull(),
  storageKey: text("storage_key").notNull(),
  version: integer("version").default(1),
  createdAt: timestamp("created_at").defaultNow(),
});

export const intakeComments = pgTable("intake_comments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  intakeItemId: integer("intake_item_id").notNull(),
  authorUserId: integer("author_user_id").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const intakeStatusHistory = pgTable("intake_status_history", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  intakeItemId: integer("intake_item_id").notNull(),
  oldStatus: text("old_status").notNull(),
  newStatus: text("new_status").notNull(),
  changedByUserId: integer("changed_by_user_id").notNull(),
  changedAt: timestamp("changed_at").defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  userId: integer("user_id").notNull(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  link: text("link"),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const uploads = pgTable("uploads", {
  id: text("id").primaryKey(),
  filename: text("filename").notNull(),
  mimeType: text("mime_type").notNull(),
  data: text("data").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// ==================== Module Insert Schemas & Types ====================

export const insertStrategicPlanSchema = createInsertSchema(strategicPlans).omit({ id: true, createdAt: true });
export const insertSwotItemSchema = createInsertSchema(swotItems).omit({ id: true });
export const insertStakeholderInputSchema = createInsertSchema(stakeholderInputs).omit({ id: true });
export const insertMissionVisionValueSchema = createInsertSchema(missionVisionValues).omit({ id: true });
export const insertGoalSchema = createInsertSchema(goals).omit({ id: true });
export const insertObjectiveSchema = createInsertSchema(objectives).omit({ id: true });
export const insertImplementationItemSchema = createInsertSchema(implementationItems).omit({ id: true });
export const insertPerformanceMetricSchema = createInsertSchema(performanceMetrics).omit({ id: true });
export const insertPlanSectionSchema = createInsertSchema(planSections).omit({ id: true });

export type InsertStrategicPlan = z.infer<typeof insertStrategicPlanSchema>;
export type StrategicPlan = typeof strategicPlans.$inferSelect;
export type InsertSwotItem = z.infer<typeof insertSwotItemSchema>;
export type SwotItem = typeof swotItems.$inferSelect;
export type InsertStakeholderInput = z.infer<typeof insertStakeholderInputSchema>;
export type StakeholderInput = typeof stakeholderInputs.$inferSelect;
export type InsertMissionVisionValue = z.infer<typeof insertMissionVisionValueSchema>;
export type MissionVisionValue = typeof missionVisionValues.$inferSelect;
export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type Goal = typeof goals.$inferSelect;
export type InsertObjective = z.infer<typeof insertObjectiveSchema>;
export type Objective = typeof objectives.$inferSelect;
export type InsertImplementationItem = z.infer<typeof insertImplementationItemSchema>;
export type ImplementationItem = typeof implementationItems.$inferSelect;
export type InsertPerformanceMetric = z.infer<typeof insertPerformanceMetricSchema>;
export type PerformanceMetric = typeof performanceMetrics.$inferSelect;
export type InsertPlanSection = z.infer<typeof insertPlanSectionSchema>;
export type PlanSection = typeof planSections.$inferSelect;

export const insertSocReportSchema = createInsertSchema(socReports).omit({ id: true, createdAt: true });
export const insertCommunityProfileSchema = createInsertSchema(communityProfiles).omit({ id: true });
export const insertRiskAssessmentSchema = createInsertSchema(riskAssessments).omit({ id: true });
export const insertCallVolumeDataSchema = createInsertSchema(callVolumeData).omit({ id: true });
export const insertDeploymentAnalysisSchema = createInsertSchema(deploymentAnalysis).omit({ id: true });
export const insertStaffingScenarioSchema = createInsertSchema(staffingScenarios).omit({ id: true });
export const insertApparatusInventorySchema = createInsertSchema(apparatusInventory).omit({ id: true });
export const insertStationAnalysisSchema = createInsertSchema(stationAnalysis).omit({ id: true });
export const insertComplianceBenchmarkSchema = createInsertSchema(complianceBenchmarks).omit({ id: true });
export const insertSocSectionSchema = createInsertSchema(socSections).omit({ id: true });

export type InsertSocReport = z.infer<typeof insertSocReportSchema>;
export type SocReport = typeof socReports.$inferSelect;
export type InsertCommunityProfile = z.infer<typeof insertCommunityProfileSchema>;
export type CommunityProfile = typeof communityProfiles.$inferSelect;
export type InsertRiskAssessment = z.infer<typeof insertRiskAssessmentSchema>;
export type RiskAssessment = typeof riskAssessments.$inferSelect;
export type InsertCallVolumeData = z.infer<typeof insertCallVolumeDataSchema>;
export type CallVolumeData = typeof callVolumeData.$inferSelect;
export type InsertDeploymentAnalysis = z.infer<typeof insertDeploymentAnalysisSchema>;
export type DeploymentAnalysis = typeof deploymentAnalysis.$inferSelect;
export type InsertStaffingScenario = z.infer<typeof insertStaffingScenarioSchema>;
export type StaffingScenario = typeof staffingScenarios.$inferSelect;
export type InsertApparatusInventory = z.infer<typeof insertApparatusInventorySchema>;
export type ApparatusInventory = typeof apparatusInventory.$inferSelect;
export type InsertStationAnalysis = z.infer<typeof insertStationAnalysisSchema>;
export type StationAnalysis = typeof stationAnalysis.$inferSelect;
export type InsertComplianceBenchmark = z.infer<typeof insertComplianceBenchmarkSchema>;
export type ComplianceBenchmark = typeof complianceBenchmarks.$inferSelect;
export type InsertSocSection = z.infer<typeof insertSocSectionSchema>;
export type SocSection = typeof socSections.$inferSelect;

export const insertProjectMilestoneSchema = createInsertSchema(projectMilestones).omit({ id: true, createdAt: true });
export type InsertProjectMilestone = z.infer<typeof insertProjectMilestoneSchema>;
export type ProjectMilestone = typeof projectMilestones.$inferSelect;

export const insertContactEntrySchema = createInsertSchema(contactEntries).omit({ id: true, createdAt: true });
export type InsertContactEntry = z.infer<typeof insertContactEntrySchema>;
export type ContactEntry = typeof contactEntries.$inferSelect;

export const insertIntakePackageSchema = createInsertSchema(intakePackages).omit({ id: true, createdAt: true, updatedAt: true });
export const insertIntakeItemSchema = createInsertSchema(intakeItems).omit({ id: true, createdAt: true, updatedAt: true });
export const insertIntakeSubmissionSchema = createInsertSchema(intakeSubmissions).omit({ id: true, submittedAt: true });
export const insertSubmissionFileSchema = createInsertSchema(submissionFiles).omit({ id: true, createdAt: true });
export const insertIntakeCommentSchema = createInsertSchema(intakeComments).omit({ id: true, createdAt: true });
export const insertIntakeStatusHistorySchema = createInsertSchema(intakeStatusHistory).omit({ id: true, changedAt: true });
export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, createdAt: true });

export type InsertIntakePackage = z.infer<typeof insertIntakePackageSchema>;
export type IntakePackage = typeof intakePackages.$inferSelect;
export type InsertIntakeItem = z.infer<typeof insertIntakeItemSchema>;
export type IntakeItem = typeof intakeItems.$inferSelect;
export type InsertIntakeSubmission = z.infer<typeof insertIntakeSubmissionSchema>;
export type IntakeSubmission = typeof intakeSubmissions.$inferSelect;
export type InsertSubmissionFile = z.infer<typeof insertSubmissionFileSchema>;
export type SubmissionFile = typeof submissionFiles.$inferSelect;
export type InsertIntakeComment = z.infer<typeof insertIntakeCommentSchema>;
export type IntakeComment = typeof intakeComments.$inferSelect;
export type InsertIntakeStatusHistory = z.infer<typeof insertIntakeStatusHistorySchema>;
export type IntakeStatusHistory = typeof intakeStatusHistory.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;
