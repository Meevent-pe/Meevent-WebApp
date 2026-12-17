import Link from "next/link";
import { Suspense } from "react";
import { CalendarDays, ScanLine } from "lucide-react";
import { buttonVariants } from "@/shared/components/ui/button";
import {
    loadJourney,
    requireJourneySession,
    staffAssignments,
} from "@/features/admissions/server/access.server";
import {
    JourneyEmpty,
    JourneyHeading,
    JourneyStatus,
    panel,
    privatePage,
} from "@/features/admissions/components/journey-ui";
import { displayDate } from "@/features/admissions/lib/view";
import { ScreenSkeleton } from "@/shared/components/ui/screen-skeleton";

const path = "/cuenta/ingreso";
export const metadata = { ...privatePage, title: "Check-in asignado | Meevent" };

export default async function StaffEventsPage() {
    const session = await requireJourneySession(path);
    return (
        <>
            <JourneyHeading
                title="Check-in asignado"
                icon={<ScanLine className="size-5" aria-hidden="true" />}
            />
            <Suspense fallback={<ScreenSkeleton label="Cargando eventos asignados…" kind="list" />}>
                <StaffAssignments token={session.accessToken} />
            </Suspense>
        </>
    );
}

async function StaffAssignments({ token }: { token: string }) {
    const events = await loadJourney(path, () => staffAssignments(token));
    return (
        <>
            {events.length === 0 && (
                <JourneyEmpty title="No tienes eventos asignados para escanear." />
            )}
            {events.map((event) => {
                const { window } = event;
                return (
                    <article className={panel} key={event.eventId}>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <h2 className="text-xl font-semibold tracking-tight">{event.title}</h2>
                            {window && (
                                <JourneyStatus
                                    tone={window.open && !window.closed ? "success" : "neutral"}
                                >
                                    {window.closed
                                        ? "Ingreso cerrado."
                                        : window.open
                                          ? "Ingreso abierto"
                                          : "Ingreso aún cerrado"}
                                </JourneyStatus>
                            )}
                        </div>
                        <p className="flex items-center gap-2 text-sm text-neutral-600">
                            <CalendarDays className="text-meevent-ink size-4" aria-hidden="true" />
                            {displayDate(event.startsAt, event.timezone)}
                        </p>
                        {!window?.closed && (
                            <>
                                {window && !window.open && (
                                    <p className="text-sm">
                                        Ingreso desde{" "}
                                        {displayDate(
                                            new Date(window.opensAt).toISOString(),
                                            event.timezone
                                        )}
                                        .
                                    </p>
                                )}
                                <Link
                                    className={`${buttonVariants()} bg-meevent-ink hover:bg-meevent-ink/90 rounded-xl`}
                                    href={`${path}/${event.eventId}`}
                                >
                                    <ScanLine className="size-4" aria-hidden="true" /> Abrir escáner
                                </Link>
                            </>
                        )}
                    </article>
                );
            })}
        </>
    );
}
