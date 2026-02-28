import { db } from "./db";
import { clients, associates, projects, tasks } from "@shared/schema";
import { sql, eq } from "drizzle-orm";

async function ensureProjects() {
  const apTriton = (await db.select().from(clients).where(eq(clients.name, "AP Triton")))[0];
  if (!apTriton) return;

  const existingProjects = await db.select().from(projects).where(eq(projects.clientId, apTriton.id));
  const projectNames = existingProjects.map(p => p.name);

  const projectsToSeed = [
    {
      name: "Vallejo Casino Project",
      clientId: apTriton.id,
      status: "active",
      contractType: "fixed",
      budgetAmount: "2025.00",
      billingMethod: "percentage_progress",
      description: "Fire service impact analysis for Vallejo Casino development",
      tasks: [
        "Site Visit(s) (if applicable)",
        "Project Initiation",
        "Project Team Meetings",
        "Team Revisions after Technical Review",
        "Evaluate Emergency Access and Egress Routes",
        "Fire Department Capacity and Deployment Analysis",
        "Infrastructure and Water Supply Review",
        "Wildfire Risk Mitigation and Vegetation Management",
        "Regulatory Compliance and Design Review",
        "Integration with Community Risk Assessment-Standards of Cover Deployment",
        "Mutual Aid and Staffing Impact",
      ],
    },
    {
      name: "Vallejo CRA-SOC-SP",
      clientId: apTriton.id,
      status: "active",
      contractType: "fixed",
      budgetAmount: "5051.00",
      billingMethod: "percentage_progress",
      description: "Community Risk Assessment - Standards of Cover - Strategic Plan for City of Vallejo",
      tasks: [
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
    },
  ];

  for (const p of projectsToSeed) {
    if (projectNames.includes(p.name)) continue;
    const { tasks: taskList, ...projectData } = p;
    const [created] = await db.insert(projects).values(projectData).returning();
    if (created && taskList.length > 0) {
      await db.insert(tasks).values(taskList.map(t => ({ projectId: created.id, title: t, status: "todo" })));
    }
    console.log(`Created project: ${p.name} with ${taskList.length} tasks`);
  }
}

const clientNumberMap: Record<string, string> = {
  "AP Triton": "25-001",
  "FDAC": "25-002",
  "CSFA": "25-003",
  "Tribal Fire": "25-004",
  "Folsom": "25-005",
  "Placer County": "26-001",
  "Linda Fire District": "26-002",
  "Sacramento Fire Department": "26-003",
  "Cameron Park": "26-004",
};

async function ensureClientNumbers() {
  const allClients = await db.select().from(clients);
  for (const c of allClients) {
    const expected = clientNumberMap[c.name];
    if (expected && c.clientNumber !== expected) {
      await db.update(clients).set({ clientNumber: expected }).where(eq(clients.id, c.id));
      console.log(`Set client number for ${c.name}: ${expected}`);
    }
  }
}

export async function seedDatabase() {
  const existingClients = await db.select().from(clients);
  if (existingClients.length > 0) {
    const hasRealClients = existingClients.some(c => c.name === "AP Triton" || c.name === "Cameron Park" || c.name === "FDAC");
    if (hasRealClients) {
      await ensureClientNumbers();
      await ensureProjects();
      return;
    }

    console.log("Clearing sample data and reseeding with real clients...");
    await db.execute(sql`DELETE FROM invoice_line_items`);
    await db.execute(sql`DELETE FROM payments`);
    await db.execute(sql`DELETE FROM invoices`);
    await db.execute(sql`DELETE FROM expenses`);
    await db.execute(sql`DELETE FROM time_entries`);
    await db.execute(sql`DELETE FROM tasks`);
    await db.execute(sql`DELETE FROM project_updates`);
    await db.execute(sql`DELETE FROM project_assignments`);
    await db.execute(sql`DELETE FROM associate_invoices`);
    await db.execute(sql`DELETE FROM contacts`);
    await db.execute(sql`DELETE FROM projects`);
    await db.execute(sql`DELETE FROM associates`);
    await db.execute(sql`DELETE FROM clients`);
  }

  console.log("Seeding database with real client data...");

  await db.insert(clients).values([
    {
      name: "AP Triton",
      contactName: "John Smith",
      contactTitle: "President",
      contactEmail: "john@aptriton.com",
      contactPhone: "(916) 555-1234",
      address: "123 Fire Way, Sacramento, CA",
      website: "aptriton.com",
      contractStatus: "active",
      billingTerms: "Net 30",
    },
    {
      name: "Tribal Fire",
      contractStatus: "active",
      billingTerms: "Net 30",
    },
    {
      name: "Cameron Park",
      contractStatus: "active",
      billingTerms: "Net 30",
    },
    {
      name: "FDAC",
      contractStatus: "active",
      billingTerms: "Net 30",
    },
    {
      name: "CSFA",
      contractStatus: "active",
      billingTerms: "Net 30",
    },
    {
      name: "Folsom",
      contractStatus: "active",
      billingTerms: "Net 30",
    },
    {
      name: "Linda Fire District",
      contractStatus: "active",
      billingTerms: "Net 30",
    },
    {
      name: "Placer County",
      contractStatus: "active",
      billingTerms: "Net 30",
    },
    {
      name: "Sacramento Fire Department",
      contractStatus: "active",
      billingTerms: "Net 30",
    },
    {
      name: "Strategic Public Safety Solutions",
      notes: "Internal client for SPS projects and operations",
      contractStatus: "active",
      billingTerms: "Internal",
    },
  ]);

  const existingAssociates = await db.select().from(associates);
  if (existingAssociates.length === 0) {
    await db.insert(associates).values([
      {
        name: "Maurice Johnson",
        role: "Owner",
        entity: "MJPSA",
        email: "maurice@mjpsa.com",
        phone: "(916) 555-0001",
      },
      { name: "Mike Lozano", role: "Owner", entity: "SPS" },
      { name: "Mike MacKenzie", role: "Senior Associate", entity: "SPS" },
      { name: "Cristy Jorgensen", role: "Associate", entity: "SPS" },
      { name: "Ty Bailey", role: "Associate", entity: "SPS" },
      { name: "Scott Perryman", role: "Senior Associate", entity: "SPS" },
      { name: "Brian Gonsalves", role: "Associate", entity: "SPS" },
      { name: "Nick Lawlor", role: "Associate", entity: "SPS" },
    ]);
  }

  console.log("Database seeded successfully with real data!");
}
