import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { OrganizerEventNavigation } from "@/features/organizer/components/organizer-event-navigation";
import { getSession } from "@/features/auth/session.server";
import {
    readEventForOrganizerView,
    readEventPublicationForOrganizerView,
} from "@/features/organizer/server/event-view.server";
import { numberId } from "@/features/admissions/lib/view";
import { JourneyStatus } from "@/features/admissions/components/journey-ui";
import { workflowLabel } from "@/features/events/lib/workflow-labels";
import {
    draftPublicationStage,
    EventPublicationProgress,
} from "@/features/organizer/components/event-publication-guide";
import { Skeleton } from "@/shared/components/ui/skeleton";

async function DraftProgress({ id, token }: { id: number; token: string }) {
    const { readiness } = await readEventPublicationForOrganizerView(token, id);
    return <EventPublicationProgress readiness={readiness} />;
}

export default async function OrganizerEventLayout({
    children,
    params,
}: {
    children: ReactNode;
    params: Promise<{ id: string }>;
}) {
    const id = numberId((await params).id);
    const session = await getSession();
    if (!id || session?.role !== "ORGANIZER") return children;

    const event = await readEventForOrganizerView(id, session.accessToken).catch(() => null);
    if (!event) return children;

    const { title, status, reviewStatus, situation, firstPublishedAt, slug } = event;
    const stage = draftPublicationStage(event);
    const hasPublicEvent = Boolean(firstPublishedAt) && status !== "DRAFT";
    const reviewVisible = ["PENDING", "IN_REVIEW", "REJECTED", "REVOKED"].includes(reviewStatus);

    return (
        <div className="space-y-5 sm:space-y-6">
            <div className="space-y-3 sm:space-y-4">
                <header className="flex items-center justify-between gap-x-3 pt-1 sm:gap-x-6">
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1.5">
                        <h1 className="min-w-0 text-3xl leading-tight font-semibold tracking-tight wrap-break-word text-neutral-950 sm:text-4xl">
                            {title}
                        </h1>
                        <JourneyStatus tone="brand">{workflowLabel(status)}</JourneyStatus>
                        {reviewVisible && (
                            <span className="text-sm text-neutral-600">
                                Revisión: {workflowLabel(reviewStatus)}
                            </span>
                        )}
                        {firstPublishedAt && status === "PUBLISHED" && situation !== "UPCOMING" && (
                            <span className="text-sm text-neutral-600">
                                {workflowLabel(situation)}
                            </span>
                        )}
                    </div>
                    {stage === "requirements" && (
                        <div className="w-28 shrink-0 sm:w-40">
                            <Suspense fallback={<Skeleton className="h-7 w-full" />}>
                                <DraftProgress id={id} token={session.accessToken} />
                            </Suspense>
                        </div>
                    )}
                    {hasPublicEvent && (
                        <Link
                            href={`/eventos/${encodeURIComponent(slug)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-meevent-ink inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm hover:bg-neutral-100"
                        >
                            <span className="sr-only sm:not-sr-only">Ver evento</span>
                            <ArrowUpRight className="size-4" aria-hidden="true" />
                        </Link>
                    )}
                </header>
                <OrganizerEventNavigation id={id} published={Boolean(firstPublishedAt)} />
            </div>
            {children}
        </div>
    );
}
