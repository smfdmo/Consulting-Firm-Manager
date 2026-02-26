import { db } from "./db";
import { clients, projects, tasks, timeEntries, expenses, invoices, invoiceLineItems } from "@shared/schema";
import { sql } from "drizzle-orm";

export async function seedDatabase() {
  const existingClients = await db.select().from(clients);
  if (existingClients.length > 0) return;

  console.log("Seeding database with sample data...");

  const [c1] = await db.insert(clients).values({
    name: "City of Riverside",
    contactName: "Sarah Mitchell",
    contactEmail: "s.mitchell@riverside.gov",
    contactPhone: "(951) 555-0142",
    address: "3900 Main Street, Riverside, CA 92522",
    notes: "Primary public safety consulting engagement. Annual retainer for strategic advisory.",
    contractStatus: "active",
    billingTerms: "Net 30",
  }).returning();

  const [c2] = await db.insert(clients).values({
    name: "Metro Transit Authority",
    contactName: "James Chen",
    contactEmail: "j.chen@metrotransit.org",
    contactPhone: "(213) 555-0198",
    address: "One Gateway Plaza, Los Angeles, CA 90012",
    notes: "Transit security assessment project. Fixed fee engagement.",
    contractStatus: "active",
    billingTerms: "Net 45",
  }).returning();

  const [c3] = await db.insert(clients).values({
    name: "Oakwood County Sheriff",
    contactName: "Deputy Chief Robert Williams",
    contactEmail: "r.williams@oakwoodcounty.gov",
    contactPhone: "(714) 555-0267",
    address: "550 N. Flower Street, Santa Ana, CA 92703",
    notes: "Community policing strategy development. Hourly engagement.",
    contractStatus: "active",
    billingTerms: "Net 30",
  }).returning();

  const [c4] = await db.insert(clients).values({
    name: "Statewide Emergency Services",
    contactName: "Dr. Amanda Foster",
    contactEmail: "a.foster@ses.ca.gov",
    contactPhone: "(916) 555-0321",
    address: "3650 Schriever Ave, Mather, CA 95655",
    notes: "Emergency preparedness planning. In early discussions.",
    contractStatus: "prospect",
    billingTerms: "Net 30",
  }).returning();

  // Projects
  const [p1] = await db.insert(projects).values({
    clientId: c1.id,
    name: "Public Safety Strategic Plan 2025",
    description: "Comprehensive strategic planning for Riverside public safety operations including fire, police, and emergency management.",
    status: "active",
    contractType: "retainer",
    budgetAmount: "120000.00",
    hourlyRate: "275.00",
    startDate: "2025-01-15",
    endDate: "2025-12-31",
    tags: "strategy,planning,public-safety",
  }).returning();

  const [p2] = await db.insert(projects).values({
    clientId: c1.id,
    name: "Police Department Accreditation Review",
    description: "Pre-assessment review and preparation for CALEA accreditation process.",
    status: "active",
    contractType: "hourly",
    budgetAmount: "45000.00",
    hourlyRate: "250.00",
    startDate: "2025-02-01",
    endDate: "2025-06-30",
    tags: "accreditation,police,review",
  }).returning();

  const [p3] = await db.insert(projects).values({
    clientId: c2.id,
    name: "Transit Security Assessment",
    description: "Full security vulnerability assessment of the Metro Transit rail and bus systems.",
    status: "active",
    contractType: "flat",
    budgetAmount: "85000.00",
    hourlyRate: "300.00",
    startDate: "2025-01-01",
    endDate: "2025-04-30",
    tags: "transit,security,assessment",
  }).returning();

  const [p4] = await db.insert(projects).values({
    clientId: c3.id,
    name: "Community Policing Program Design",
    description: "Design and implementation support for a new community-oriented policing strategy.",
    status: "active",
    contractType: "hourly",
    budgetAmount: "60000.00",
    hourlyRate: "250.00",
    startDate: "2025-03-01",
    endDate: "2025-09-30",
    tags: "community,policing,strategy",
  }).returning();

  const [p5] = await db.insert(projects).values({
    clientId: c4.id,
    name: "Emergency Preparedness Proposal",
    description: "Proposal development for statewide emergency preparedness consulting engagement.",
    status: "pipeline",
    contractType: "flat",
    budgetAmount: "200000.00",
    hourlyRate: "275.00",
    startDate: "2025-04-01",
    tags: "emergency,proposal,state",
  }).returning();

  // Tasks
  const taskData = [
    { projectId: p1.id, title: "Stakeholder Interview Schedule", status: "done", priority: "high", dueDate: "2025-02-15", assignedEntity: "SPS" },
    { projectId: p1.id, title: "Current State Assessment Report", status: "in-progress", priority: "high", dueDate: "2025-03-15", assignedEntity: "MJPSA" },
    { projectId: p1.id, title: "Strategic Framework Development", status: "todo", priority: "medium", dueDate: "2025-04-30", assignedEntity: "MJPSA" },
    { projectId: p1.id, title: "Final Presentation to Council", status: "todo", priority: "high", dueDate: "2025-06-15", assignedEntity: "SPS" },
    { projectId: p2.id, title: "Gap Analysis Document", status: "in-progress", priority: "high", dueDate: "2025-03-01", assignedEntity: "MJPSA" },
    { projectId: p2.id, title: "Policy Review and Updates", status: "todo", priority: "medium", dueDate: "2025-04-01", assignedEntity: "SPS" },
    { projectId: p3.id, title: "Site Security Surveys", status: "in-progress", priority: "high", dueDate: "2025-02-28", assignedEntity: "SPS" },
    { projectId: p3.id, title: "Vulnerability Report Draft", status: "todo", priority: "high", dueDate: "2025-03-31", assignedEntity: "MJPSA" },
    { projectId: p4.id, title: "Community Needs Assessment", status: "todo", priority: "high", dueDate: "2025-03-31", assignedEntity: "SPS" },
    { projectId: p4.id, title: "Program Framework Document", status: "todo", priority: "medium", dueDate: "2025-05-15", assignedEntity: "MJPSA" },
  ];
  await db.insert(tasks).values(taskData);

  // Time Entries - recent dates
  const timeData = [
    { projectId: p1.id, date: "2026-02-20", duration: "4.50", description: "Stakeholder interviews with fire department leadership", billable: true, rate: "275.00", performedByEntity: "SPS" },
    { projectId: p1.id, date: "2026-02-21", duration: "3.00", description: "Data analysis of response time metrics", billable: true, rate: "250.00", performedByEntity: "MJPSA" },
    { projectId: p1.id, date: "2026-02-22", duration: "2.50", description: "Current state assessment writing", billable: true, rate: "250.00", performedByEntity: "MJPSA" },
    { projectId: p1.id, date: "2026-02-24", duration: "6.00", description: "Police department operational review", billable: true, rate: "275.00", performedByEntity: "SPS" },
    { projectId: p1.id, date: "2026-02-25", duration: "3.50", description: "Emergency management capability review", billable: true, rate: "275.00", performedByEntity: "SPS" },
    { projectId: p2.id, date: "2026-02-20", duration: "5.00", description: "CALEA standards review and gap identification", billable: true, rate: "250.00", performedByEntity: "MJPSA" },
    { projectId: p2.id, date: "2026-02-23", duration: "4.00", description: "Policy document analysis", billable: true, rate: "250.00", performedByEntity: "MJPSA" },
    { projectId: p2.id, date: "2026-02-25", duration: "2.00", description: "Department leadership debrief call", billable: true, rate: "275.00", performedByEntity: "SPS" },
    { projectId: p3.id, date: "2026-02-19", duration: "8.00", description: "On-site rail station security survey (stations 1-5)", billable: true, rate: "300.00", performedByEntity: "SPS" },
    { projectId: p3.id, date: "2026-02-21", duration: "6.00", description: "Bus depot security assessment", billable: true, rate: "300.00", performedByEntity: "SPS" },
    { projectId: p3.id, date: "2026-02-24", duration: "3.00", description: "Security technology evaluation report draft", billable: true, rate: "250.00", performedByEntity: "MJPSA" },
    { projectId: p4.id, date: "2026-02-22", duration: "4.00", description: "Community stakeholder mapping", billable: true, rate: "250.00", performedByEntity: "SPS" },
    { projectId: p4.id, date: "2026-02-25", duration: "2.50", description: "Best practices research compilation", billable: true, rate: "250.00", performedByEntity: "MJPSA" },
    { projectId: p1.id, date: "2026-01-15", duration: "2.00", description: "Project kickoff meeting", billable: true, rate: "275.00", performedByEntity: "SPS", invoiced: true },
    { projectId: p1.id, date: "2026-01-20", duration: "5.00", description: "Initial assessment work", billable: true, rate: "250.00", performedByEntity: "MJPSA", invoiced: true },
  ];
  await db.insert(timeEntries).values(timeData);

  // Expenses
  const expenseData = [
    { projectId: p1.id, date: "2026-02-20", amount: "245.00", vendor: "Marriott Hotels", category: "Travel", description: "Hotel for Riverside on-site meetings", reimbursable: true, paidByEntity: "SPS" },
    { projectId: p1.id, date: "2026-02-20", amount: "87.50", vendor: "Enterprise Rent-A-Car", category: "Travel", description: "Vehicle rental for site visits", reimbursable: true, paidByEntity: "SPS" },
    { projectId: p3.id, date: "2026-02-19", amount: "156.00", vendor: "Southwest Airlines", category: "Travel", description: "Flights for transit station surveys", reimbursable: true, paidByEntity: "SPS" },
    { projectId: p3.id, date: "2026-02-19", amount: "42.00", vendor: "Uber", category: "Travel", description: "Ground transportation to Metro stations", reimbursable: true, paidByEntity: "MJPSA" },
    { projectId: p2.id, date: "2026-02-15", amount: "350.00", vendor: "CALEA", category: "Subscriptions", description: "CALEA standards documentation purchase", reimbursable: false, paidByEntity: "SPS" },
    { projectId: p4.id, date: "2026-02-22", amount: "75.00", vendor: "Office Depot", category: "Supplies", description: "Presentation materials for community meetings", reimbursable: true, paidByEntity: "MJPSA" },
  ];
  await db.insert(expenses).values(expenseData);

  // Sample invoices
  const [inv1] = await db.insert(invoices).values({
    invoiceNumber: "SPS-2026-001",
    type: "external",
    clientId: c1.id,
    date: "2026-01-31",
    dueDate: "2026-03-02",
    status: "paid",
    subtotal: "1925.00",
    tax: "0",
    total: "1925.00",
    notes: "January services for Public Safety Strategic Plan",
  }).returning();

  await db.insert(invoiceLineItems).values([
    { invoiceId: inv1.id, description: "Project kickoff and planning - 2 hrs @ $275", quantity: "2", rate: "275.00", amount: "550.00" },
    { invoiceId: inv1.id, description: "Initial assessment and analysis - 5 hrs @ $250", quantity: "5", rate: "250.00", amount: "1250.00" },
    { invoiceId: inv1.id, description: "Travel expenses - Riverside on-site", quantity: "1", rate: "125.00", amount: "125.00" },
  ]);

  const [inv2] = await db.insert(invoices).values({
    invoiceNumber: "MJPSA-2026-001",
    type: "internal",
    clientId: null,
    date: "2026-01-31",
    dueDate: "2026-02-28",
    status: "sent",
    subtotal: "1250.00",
    tax: "0",
    total: "1250.00",
    notes: "MJPSA January services billed to SPS - Strategic Plan project",
  }).returning();

  await db.insert(invoiceLineItems).values([
    { invoiceId: inv2.id, description: "Initial assessment and analysis (Strategic Plan) - 5 hrs @ $250", quantity: "5", rate: "250.00", amount: "1250.00" },
  ]);

  console.log("Database seeded successfully!");
}
