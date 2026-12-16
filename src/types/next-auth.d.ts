import type { DefaultSession } from "next-auth";
import type { AdminRole } from "@/config/constants";

declare module "next-auth" {
  interface User {
    id: string;
    name: string;
    email: string;
    role: AdminRole;
    sessionVersion: number;
  }

  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: AdminRole;
      sessionVersion: number;
    } & DefaultSession["user"];
  }
}
