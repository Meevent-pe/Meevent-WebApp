import type { ReactNode } from "react";
import { checkInLinkAvailable } from "@/features/admissions/server/access.server";
import { getSession } from "@/features/auth/session.server";
import { catalogApi } from "@/features/events/catalog/catalog-api.server";
import { AttendeeFooter } from "@/shared/components/attendee/attendee-footer";
import { AttendeeHeader } from "@/shared/components/attendee/attendee-header";
import { Toaster } from "@/shared/components/ui/sonner";
import { AccountCenterNav } from "./account-center-nav";

export default async function AccountLayout({ children }: { children: ReactNode }) {
    const [session, filters] = await Promise.all([
        getSession(),
        catalogApi.filters().catch(() => null),
    ]);
    const hasCheckIn = session ? await checkInLinkAvailable(session.accessToken) : false;
    return (
        <>
            <div className="min-h-screen bg-[#fbf8f9] text-[#291820]">
                <AttendeeHeader role={session?.role} categories={filters?.categories ?? []} />
                <div className="mx-auto grid max-w-[86rem] items-start gap-5 px-4 pt-5 pb-12 sm:px-6 sm:pt-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:pb-16">
                    {session && (
                        <AccountCenterNav
                            email={session.email}
                            organizer={session.role === "ORGANIZER"}
                            hasCheckIn={hasCheckIn}
                        />
                    )}
                    <main
                        id="contenido-principal"
                        tabIndex={-1}
                        className="meevent-account-ui min-w-0 scroll-mt-32 space-y-5 lg:scroll-mt-20"
                    >
                        {children}
                    </main>
                </div>
            </div>
            <AttendeeFooter />
            <Toaster position="top-center" />
        </>
    );
}
