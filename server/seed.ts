import { db } from "./db";
import { clients, associates, projects } from "@shared/schema";
import { sql } from "drizzle-orm";

export async function seedDatabase() {
  const existingClients = await db.select().from(clients);
  if (existingClients.length > 0) {
    const hasRealClients = existingClients.some(c => c.name === "AP Triton" || c.name === "Cameron Park" || c.name === "FDAC");
    if (hasRealClients) return;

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
