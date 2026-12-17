"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ShieldCheck,
  Package,
  FolderTree,
  Layers,
  FileText,
  ImageIcon,
  Home,
  Link2,
  BarChart3,
  History,
  Settings,
  UserCog,
  Menu,
  X,
  ExternalLink,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { signOutClient } from "@/lib/sign-out-client";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/readiness", label: "Amazon Readiness", icon: ShieldCheck },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/collections", label: "Collections", icon: Layers },
  { href: "/admin/articles", label: "Buying Guides", icon: FileText },
  { href: "/admin/media", label: "Media Library", icon: ImageIcon },
  { href: "/admin/homepage", label: "Homepage Manager", icon: Home },
  { href: "/admin/affiliate", label: "Affiliate Links", icon: Link2 },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/activity", label: "Activity History", icon: History },
  { href: "/admin/settings", label: "Website Settings", icon: Settings },
  { href: "/admin/account", label: "Account Settings", icon: UserCog },
];

export function AdminShell({
  adminName,
  adminEmail,
  siteName,
  children,
}: {
  adminName: string;
  adminEmail: string;
  siteName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const segments = pathname.split("/").filter(Boolean).slice(1); // drop "admin"

  const renderNav = (isCollapsed: boolean) => (
    <nav
      aria-label="Admin sidebar navigation"
      className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href !== "/admin/dashboard" && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            title={isCollapsed ? item.label : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-[var(--accent-primary)] text-white"
                : "text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden border-r border-[var(--border-hairline)] bg-[var(--bg-elevated)] transition-all lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:self-start",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-hairline)] px-4">
          {!collapsed && (
            <Link
              href="/admin/dashboard"
              className="font-serif text-lg font-semibold text-[var(--text-primary)] truncate"
            >
              {siteName} CMS
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
        {renderNav(collapsed)}
        <div className="border-t border-[var(--border-hairline)] p-3">
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>View public website</span>}
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[var(--bg-elevated)] shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-[var(--border-hairline)] px-4">
              <span className="font-serif text-lg font-semibold">
                {siteName} CMS
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderNav(false)}</div>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-[var(--border-hairline)] p-2 text-[var(--text-primary)] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-sm sm:flex">
              <Link
                href="/admin/dashboard"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Admin
              </Link>
              {segments.map((seg, idx) => (
                <span key={`${seg}-${idx}`} className="flex items-center gap-1.5">
                  <span className="text-[var(--border-strong)]">/</span>
                  <span className="capitalize font-medium text-[var(--text-primary)]">
                    {seg.length === 24 ? "Edit" : seg.replace(/-/g, " ")}
                  </span>
                </span>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)] sm:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Public site
            </Link>

            <Link
              href="/admin/account"
              className="flex flex-col items-end rounded-lg px-2 py-1 text-right hover:bg-[var(--bg-surface)]"
            >
              <span className="text-sm font-medium text-[var(--text-primary)]">
                {adminName}
              </span>
              <span className="hidden text-[11px] text-[var(--text-muted)] sm:block">
                {adminEmail}
              </span>
            </Link>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void signOutClient()}
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
