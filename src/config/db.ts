import mongoose from "mongoose";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config();

// === Prisma Client pour PostgreSQL ===
export const prisma = new PrismaClient();

export async function connectPostgres() {
  try {
    await prisma.$connect();
    console.log("✅ Connected to PostgreSQL successfully!");
  } catch (err) {
    console.error("❌ PostgreSQL connection error:", err);
    process.exit(1); // arrête le serveur si échec
  }
}

// === Connexion MongoDB pour les produits ===
export async function connectMongo() {
  try {
    await mongoose.connect(process.env.MONGO_URI!);
    console.log("✅ MongoDB connected!");
  } catch (err) {
    console.error("❌ MongoDB connection error:", err);
    process.exit(1);
  }
}
