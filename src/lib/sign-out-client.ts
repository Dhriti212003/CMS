export async function signOutClient(): Promise<void> {
  try {
    await fetch("/api/admin/signout", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
    });
  } finally {
    window.location.assign("/admin/login");
  }
}
