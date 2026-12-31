import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { isOpenTestRegistration } from "@/lib/pilot-registration";
import { Alert } from "@/components/ui";
import { requireSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();

  return (
    <AppShell userEmail={session.user.email} userName={session.user.name}>
      {isOpenTestRegistration() ? (
        <div className="mb-4"><Alert tone="warning">Ambiente de testes: use somente dados fictícios. Não utilize para emissão de laudos clínicos.</Alert></div>
      ) : null}
      {children}
    </AppShell>
  );
}
