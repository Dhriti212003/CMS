import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { NotFoundError, UnauthorizedError } from "@/lib/errors";
import { logActivity } from "@/modules/activity/service";
import { UserModel } from "./model";
import type { ChangePasswordInput, UpdateProfileInput } from "./validation";

export interface AdminAccountView {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function getAdminAccount(userId: string): Promise<AdminAccountView> {
  await connectDB();
  const user = await UserModel.findById(userId).lean();
  if (!user) {
    throw new NotFoundError("Administrator account not found.");
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    lastLoginAt: user.lastLoginAt ? new Date(user.lastLoginAt).toISOString() : null,
    createdAt: new Date(user.createdAt).toISOString(),
    updatedAt: new Date(user.updatedAt).toISOString(),
  };
}

export async function listSuperAdmins(): Promise<
  Array<{ id: string; name: string; email: string }>
> {
  await connectDB();
  const admins = await UserModel.find({ role: "SUPER_ADMIN" })
    .select("name email")
    .sort({ createdAt: 1 })
    .lean();

  return admins.map((a) => ({
    id: a._id.toString(),
    name: a.name,
    email: a.email,
  }));
}

export async function updateAdminProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<AdminAccountView> {
  await connectDB();
  const user = await UserModel.findById(userId);
  if (!user) {
    throw new NotFoundError("Administrator account not found.");
  }

  user.name = input.name.trim();
  await user.save();

  await logActivity({
    userId: user._id.toString(),
    actorName: user.name,
    action: "UPDATE_PROFILE",
    resourceType: "ACCOUNT",
    resourceId: user._id.toString(),
    description: `${user.name} updated their administrator display name.`,
  });

  return getAdminAccount(userId);
}

export async function changeAdminPassword(
  userId: string,
  input: ChangePasswordInput
): Promise<{ sessionInvalidated: boolean }> {
  await connectDB();
  const user = await UserModel.findById(userId).select("+passwordHash");
  if (!user) {
    throw new NotFoundError("Administrator account not found.");
  }

  const matches = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!matches) {
    throw new UnauthorizedError("Current password is incorrect.");
  }

  const newHash = await bcrypt.hash(input.newPassword, 12);
  user.passwordHash = newHash;
  // Increment sessionVersion so all active sessions are invalidated
  user.sessionVersion += 1;
  await user.save();

  await logActivity({
    userId: user._id.toString(),
    actorName: user.name,
    action: "CHANGE_PASSWORD",
    resourceType: "ACCOUNT",
    resourceId: user._id.toString(),
    description: `${user.name} changed their password and invalidated existing sessions.`,
  });

  return { sessionInvalidated: true };
}
