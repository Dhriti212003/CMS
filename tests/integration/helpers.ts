import "dotenv/config";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { connectDB, disconnectDB } from "@/lib/db";

export function configureTestDatabase(): void {
  const base =
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/affiliate_discovery_cms";
  const dbName = `affiliate_cms_test_${randomBytes(6).toString("hex")}`;
  const match = base.match(/^(mongodb(?:\+srv)?:\/\/[^/]+\/)([^?]+)/);
  const uri = match
    ? `${match[1]}${dbName}${base.slice(match[0].length)}`
    : `${base.replace(/\/$/, "")}/${dbName}`;
  process.env.MONGODB_URI = uri;
}

export async function initTestDatabase(): Promise<void> {
  configureTestDatabase();
  await connectDB();
}

export async function clearTestDatabase(): Promise<void> {
  const conn = await connectDB();
  const db = conn.connection.db;
  if (db) {
    const collections = await db.listCollections().toArray();
    await Promise.all(collections.map((c) => db.collection(c.name).deleteMany({})));
  }
}

export async function closeTestDatabase(): Promise<void> {
  const db = mongoose.connection.db;
  if (db) await db.dropDatabase();
  await disconnectDB();
}
