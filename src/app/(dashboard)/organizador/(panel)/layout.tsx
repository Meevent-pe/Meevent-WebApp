import Link from "next/link";
import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { OrganizerPanelShell } from "@/features/organizer/components/organizer-panel-shell";
import { requireOrganizerProfile } from "@/features/organizer/server/current-profile.server";
import { Toaster } from "@/shared/components/ui/sonner";

export default async function OrganizerPanelLayout({ children }: { children: ReactNode }) {
    const [profile, cookieStore] = await Promise.all([requireOrganizerProfile(), cookies()]);
    return (
        <OrganizerPanelShell
            name={profile.displayName?.trim() || "Mi organización"}
            logoUrl={profile.logoUrl}
            defaultOpen={cookieStore.get("meevent_sidebar_state")?.value !== "false"}
        >
            {!profile.profileComplete && (
                <p className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                    Puedes crear borradores. Para solicitar publicación,{" "}
                    <Link className="font-medium underline" href="/organizador/perfil">
                        completa tu perfil
                    </Link>{" "}
                    y envíalo a revisión de Meevent.
                </p>
            )}
            {children}
            <Toaster position="top-center" />
        </OrganizerPanelShell>
    );
}
