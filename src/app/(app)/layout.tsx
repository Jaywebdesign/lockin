import { AppShell } from "@/components/layout/app-shell";
import { requireAppContext } from "@/lib/data/auth";

/** Every signed-in page shares this frame: sidebar, mobile nav, notifications. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireAppContext();

  return (
    <AppShell profile={profile} email={user.email ?? ""}>
      {children}
    </AppShell>
  );
}
