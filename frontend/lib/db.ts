import mongoose from "mongoose";
import dns from "dns";

export async function connectDB() {
  if (mongoose.connection.readyState >= 1) return;
  const uri = process.env.DATABASE_URL;
  if (!uri) throw new Error("DATABASE_URL is not configured.");

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 6000 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("querySrv")) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 6000 });
      return;
    }
    throw err;
  }
}
