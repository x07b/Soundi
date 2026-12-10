import { PrismaClient } from "@prisma/client";

const runtime = globalThis as typeof globalThis & { soundiDatabase?: PrismaClient };

export const db = runtime.soundiDatabase ?? new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL || "file:./soundi.dev.db",
  log: [],
});

if (process.env.NODE_ENV !== "production") runtime.soundiDatabase = db;
