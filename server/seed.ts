import { db } from "./db";
import { clients } from "@shared/schema";

export async function seedDatabase() {
  const existingClients = await db.select().from(clients);
  if (existingClients.length > 0) return;

  console.log("Seeding database with client data...");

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

  console.log("Database seeded successfully!");
}
