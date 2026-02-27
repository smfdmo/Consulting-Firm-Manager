import { db } from "./db";
import { clients, associates } from "@shared/schema";

export async function seedDatabase() {
  const existingClients = await db.select().from(clients);
  if (existingClients.length > 0) return;

  console.log("Seeding database...");

  await db.insert(clients).values([
    { name: "AP Triton", contractStatus: "active", billingTerms: "Net 30" },
    { name: "Tribal Fire", contractStatus: "active", billingTerms: "Net 30" },
    { name: "Cameron Park", contractStatus: "active", billingTerms: "Net 30" },
    { name: "FDAC", contractStatus: "active", billingTerms: "Net 30" },
    { name: "CSFA", contractStatus: "active", billingTerms: "Net 30" },
    { name: "Folsom", contractStatus: "active", billingTerms: "Net 30" },
    { name: "Linda Fire District", contractStatus: "active", billingTerms: "Net 30" },
    { name: "Placer County", contractStatus: "active", billingTerms: "Net 30" },
    { name: "Sacramento Fire Department", contractStatus: "active", billingTerms: "Net 30" },
  ]);

  const existingAssociates = await db.select().from(associates);
  if (existingAssociates.length === 0) {
    await db.insert(associates).values([
      { name: "Maurice Johnson", role: "Owner", entity: "MJPSA" },
      { name: "Mike Lozano", role: "Owner", entity: "SPS" },
      { name: "Mike MacKenzie", role: "Senior Associate", entity: "SPS" },
      { name: "Cristy Jorgensen", role: "Associate", entity: "SPS" },
      { name: "Ty Bailey", role: "Associate", entity: "SPS" },
      { name: "Scott Perryman", role: "Senior Associate", entity: "SPS" },
      { name: "Brian Gonsalves", role: "Associate", entity: "SPS" },
      { name: "Nick Lawlor", role: "Associate", entity: "SPS" },
    ]);
  }

  console.log("Database seeded successfully!");
}
