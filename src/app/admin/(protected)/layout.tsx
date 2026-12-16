import { requireSuperAdminPage } from "@/lib/authorization";
import { getOrCreateSiteSettings } from "@/modules/settings/service";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [admin, settings] = await Promise.all([
    requireSuperAdminPage(),
    getOrCreateSiteSettings(),
  ]);

  return (
    <AdminShell
      adminName={admin.name}
      adminEmail={admin.email}
      siteName={settings.siteName}
    >
      {children}
    </AdminShell>
  );
}
