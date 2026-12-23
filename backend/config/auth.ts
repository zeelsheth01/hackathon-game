import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import User from "../models/User";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dns from "dns";

const connectMongoose = async () => {
  if (mongoose.connection.readyState >= 1) return;
  if (!process.env.DATABASE_URL) {
    throw new Error("Database is not configured (missing DATABASE_URL).");
  }
  try {
    await mongoose.connect(process.env.DATABASE_URL, {
      serverSelectionTimeoutMS: 6000,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);

    // Retry with public DNS if local router/ISP refuses SRV lookups
    if (msg.includes("querySrv")) {
      try {
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        await mongoose.connect(process.env.DATABASE_URL, {
          serverSelectionTimeoutMS: 6000,
        });
        return;
      } catch (retryErr: unknown) {
        console.error("MongoDB SRV retry failed:", retryErr);
      }
    }

    if (msg.includes("ECONNREFUSED") && (msg.includes("127.0.0.1") || msg.includes("localhost"))) {
      throw new Error(
        "Cannot connect to local MongoDB (127.0.0.1:27017). Start MongoDB locally, or use a MongoDB Atlas mongodb+srv:// URL for Vercel/Render."
      );
    }
    if (msg.toLowerCase().includes("bad auth") || msg.toLowerCase().includes("authentication failed")) {
      throw new Error("MongoDB authentication failed. Double-check username/password in DATABASE_URL.");
    }
    if (msg.toLowerCase().includes("whitelist") || msg.toLowerCase().includes("ip")) {
      throw new Error("MongoDB Atlas blocked this server IP. Add 0.0.0.0/0 in Atlas Network Access.");
    }
    throw new Error("Unable to connect to MongoDB Atlas. Check Network Access (0.0.0.0/0) and DATABASE_URL.");
  }
};

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Email & Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        name: { label: "Name", type: "text" },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password || "";
        const providedName = credentials?.name?.trim();

        if (!email || !password) {
          throw new Error("Please enter both your email and password.");
        }

        if (password.length < 6) {
          throw new Error("Password must be at least 6 characters.");
        }

        await connectMongoose();

        // Single-step auth: sign in existing users or auto-create new accounts
        let user = await User.findOne({ email });

        if (!user) {
          const hashedPassword = await bcrypt.hash(password, 10);
          const hackerId = `HACK-${Math.floor(1000 + Math.random() * 9000)}`;
          const fallbackName = email.split("@")[0];

          user = await User.create({
            name: providedName || fallbackName,
            email,
            password: hashedPassword,
            hackerId,
          });
        } else {
          if (!user.password) {
            // Legacy account without password — allow setting it on first login
            user.password = await bcrypt.hash(password, 10);
            await user.save();
          } else {
            const isValid = await bcrypt.compare(password, user.password);
            if (!isValid) {
              throw new Error("Incorrect password for this email.");
            }
          }
        }

        return {
          id: user._id.toString(),
          hackerId: user.hackerId,
          name: user.name,
          email: user.email,
        } as { id: string; hackerId?: string; name?: string; email?: string };
      },
    }),
  ],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.hackerId = (user as { hackerId?: string }).hackerId;
      } else if (!token.hackerId && token.sub) {
        await connectMongoose();
        const dbUser = await User.findById(token.sub);
        if (dbUser?.hackerId) {
          token.hackerId = dbUser.hackerId;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        (session.user as { id?: string; hackerId?: string }).id = token.sub;
        (session.user as { id?: string; hackerId?: string }).hackerId =
          token.hackerId as string | undefined;
      }
      return session;
    },
  },
  pages: {
    signIn: "/auth/signin",
  },
};
