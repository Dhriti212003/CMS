import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { getAuthSecret } from "@/config/env";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/modules/users/model";
import {
  buildLoginRateLimitKey,
  checkLoginRateLimit,
  clearLoginRateLimit,
  recordFailedLogin,
} from "@/modules/auth/rate-limit";
import { logActivity } from "@/modules/activity/service";

const credentialsSchema = z.object({
  email: z.string().email().max(150),
  password: z.string().min(1).max(200),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  secret: getAuthSecret(),
  providers: [
    Credentials({
      name: "Super Admin Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials, request) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase().trim();
        const forwardedFor = request?.headers?.get("x-forwarded-for");
        const ip = forwardedFor?.split(",")[0]?.trim() || "local";
        const rateKey = buildLoginRateLimitKey(email, ip);

        const rateStatus = await checkLoginRateLimit(rateKey);
        if (!rateStatus.allowed) {
          throw new Error("RATE_LIMITED");
        }

        await connectDB();
        const user = await UserModel.findOne({ email }).select("+passwordHash");

        if (!user || user.status !== "ACTIVE" || user.role !== "SUPER_ADMIN") {
          await recordFailedLogin(rateKey);
          return null;
        }

        const passwordValid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );
        if (!passwordValid) {
          await recordFailedLogin(rateKey);
          return null;
        }

        await clearLoginRateLimit(rateKey);
        user.lastLoginAt = new Date();
        await user.save();

        await logActivity({
          userId: user._id.toString(),
          actorName: user.name,
          action: "LOGIN",
          resourceType: "AUTH",
          resourceId: user._id.toString(),
          description: `${user.name} signed in to the Super Admin dashboard.`,
        });

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
});
