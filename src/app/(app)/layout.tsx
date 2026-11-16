import { Sidebar } from "@/components/layout/sidebar";
import { getRoleLabel, isAdmin, requireSession } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const admin = isAdmin(session);

  return (
    <div className="min-h-dvh">
      <Sidebar nama={session.nama} roleLabel={getRoleLabel(session.role, session.user)} isAdmin={admin} />
      <main className="lg:pl-64">
        <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">{children}</div>
      </main>
    </div>
  );
}

