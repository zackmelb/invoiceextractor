import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/session";
import { AccessibilityToggle } from "@/components/AccessibilityToggle";
import { ConnectGmailButton } from "@/components/ConnectGmailButton";
import { SyncButton } from "@/components/SyncButton";

export default async function SettingsPage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");

  const [user, googleAccount] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.account.findFirst({ where: { userId, provider: "google" } }),
  ]);

  const cookieStore = cookies();
  const fontSize = cookieStore.get("fontSize")?.value ?? "normal";
  const highContrast = cookieStore.get("highContrast")?.value === "true";

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-bold sm:text-4xl">Settings</h1>

      <section className="app-card flex flex-col gap-4 rounded-xl2 p-5">
        <h2 className="text-2xl font-bold">Gmail</h2>
        {googleAccount?.refresh_token ? (
          <>
            <p className="text-lg app-card-secondary">
              Your Gmail account is connected.
              {user?.lastSyncedAt && (
                <> Last checked {new Date(user.lastSyncedAt).toLocaleString()}.</>
              )}
            </p>
            <SyncButton />
          </>
        ) : (
          <>
            <p className="text-lg app-card-secondary">
              Connect your Gmail so the app can automatically find bills sent to your inbox.
            </p>
            <ConnectGmailButton />
          </>
        )}
      </section>

      <section className="app-card flex flex-col gap-4 rounded-xl2 p-5">
        <h2 className="text-2xl font-bold">Make it easier to read</h2>
        <AccessibilityToggle initialFontSize={fontSize} initialHighContrast={highContrast} />
      </section>
    </div>
  );
}
