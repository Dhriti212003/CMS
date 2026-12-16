import type { NextAuthConfig } from "next-auth";
import type { AdminRole } from "@/config/constants";

/**
 * Edge-safe Auth.js configuration (no Mongoose or Node-only imports).
 * Full Credentials verification lives in src/lib/auth.ts.
 */
export const authConfig: NextAuthConfig = {
  pages: {
    signIn: "/admin/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  trustHost: true,
  providers: [],
  callbacks: {
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
        token.role = user.role;
        token.sessionVersion = user.sessionVersion;
      }
      if (trigger === "update" && session?.name) {
        token.name = session.name;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = String(token.id);
        session.user.name = String(token.name ?? "");
        session.user.email = String(token.email ?? "");
        session.user.role = (token.role as AdminRole) ?? "SUPER_ADMIN";
        session.user.sessionVersion = Number(token.sessionVersion ?? 1);
      }
      return session;
    },
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = Boolean(auth?.user?.id);
      const isLoginRoute = nextUrl.pathname === "/admin/login";
      const isProtectedAdmin =
        nextUrl.pathname.startsWith("/admin") && !isLoginRoute;

      if (isProtectedAdmin && !isLoggedIn) {
        return false; // Redirects to /admin/login
      }
      if (isLoginRoute && isLoggedIn) {
        return Response.redirect(new URL("/admin/dashboard", nextUrl));
      }
      return true;
    },
  },
};
