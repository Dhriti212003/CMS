import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import { UserModel } from "@/modules/users/model";

export interface AuthenticatedAdmin {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN";
  sessionVersion: number;
  lastLoginAt: Date | null;
}

/**
 * Authoritative server-side Super Admin verification.
 * Validates the Auth.js session AND checks live MongoDB status & sessionVersion
 * so password resets or disabled accounts immediately invalidate stale tokens.
 */
export async function getAuthenticatedSuperAdmin(): Promise<AuthenticatedAdmin | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  await connectDB();
  const user = await UserModel.findById(session.user.id).lean();
  if (!user) return null;
  if (user.status !== "ACTIVE" || user.role !== "SUPER_ADMIN") return null;
  if (user.sessionVersion !== session.user.sessionVersion) return null;

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: "SUPER_ADMIN",
    sessionVersion: user.sessionVersion,
    lastLoginAt: user.lastLoginAt ?? null,
  };
}

/**
 * Used in API Route Handlers and Server Actions to enforce Super Admin auth.
 */
export async function requireSuperAdmin(): Promise<AuthenticatedAdmin> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new UnauthorizedError("Please sign in to access administrator resources.");
  }

  if (session.user.role !== "SUPER_ADMIN") {
    throw new ForbiddenError("Super Admin privileges are required.");
  }

  await connectDB();
  const user = await UserModel.findById(session.user.id).lean();
  if (!user || user.status !== "ACTIVE") {
    throw new UnauthorizedError("Administrator account is inactive or unavailable.");
  }

  if (user.sessionVersion !== session.user.sessionVersion) {
    throw new UnauthorizedError("Your session has expired. Please sign in again.");
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: "SUPER_ADMIN",
    sessionVersion: user.sessionVersion,
    lastLoginAt: user.lastLoginAt ?? null,
  };
}

/**
 * Used in protected Admin Server Components / Layouts to redirect unauthenticated users.
 */
export async function requireSuperAdminPage(): Promise<AuthenticatedAdmin> {
  const admin = await getAuthenticatedSuperAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  return admin;
}
