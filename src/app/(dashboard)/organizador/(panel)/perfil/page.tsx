import { Mail } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOrganizerProfile } from "@/features/organizer/server/current-profile.server";
import { OrganizerAvatar } from "@/features/organizer/components/organizer-avatar";
import { OrganizerProfileForm } from "@/features/organizer/components/organizer-profile-form";
import { OrganizerReview } from "@/features/organizer/components/organizer-review";
import { organizerApi } from "@/features/organizer/server/organizer-api.server";
import { getSession } from "@/features/auth/session.server";

export const metadata = {
    title: "Perfil del organizador | Meevent",
    robots: { index: false, follow: false },
};

const joinedFormat = new Intl.DateTimeFormat("es-PE", {
    month: "long",
    year: "numeric",
    timeZone: "America/Lima",
});

export default async function OrganizerProfilePage() {
    const session = await getSession();
    if (session?.role !== "ORGANIZER") redirect("/iniciar-sesion?next=/organizador/perfil");
    const [profile, review] = await Promise.all([
        requireOrganizerProfile(),
        organizerApi.review(session.accessToken),
    ]);
    const name = profile.displayName?.trim() || "Mi organización";
    const joined = new Date(profile.createdAt);
    const approved = review.profileApproved ?? (review.status === "APPROVED" && profile.verified);
    const nextReviewDate =
        review.nextUpdateAllowedAt && new Date(review.nextUpdateAllowedAt) > new Date()
            ? review.nextUpdateAllowedAt
            : null;

    return (
        <div className="space-y-6">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5">
                <h1 className="text-2xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
                    Mi perfil de organizador
                </h1>
                <div className="flex min-w-0 items-center gap-3">
                    <OrganizerAvatar
                        name={name}
                        logoUrl={profile.logoUrl}
                        className="size-11 text-base"
                    />
                    <div className="min-w-0">
                        <p className="font-semibold wrap-anywhere text-neutral-900">{name}</p>
                        {!Number.isNaN(joined.getTime()) && (
                            <p className="mt-0.5 text-sm text-neutral-600">
                                En Meevent desde{" "}
                                <time dateTime={profile.createdAt}>
                                    {joinedFormat.format(joined)}
                                </time>
                            </p>
                        )}
                    </div>
                </div>
            </header>
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17.5rem] lg:gap-6">
                <div className="space-y-4 lg:sticky lg:top-24 lg:order-2">
                    <OrganizerReview
                        review={review}
                        approved={approved}
                        profileComplete={profile.profileComplete}
                        nextReviewDate={nextReviewDate}
                    />
                    <section className="space-y-2 rounded-lg border border-neutral-200 bg-white p-4 sm:p-5">
                        <h2 className="flex items-center gap-2 text-base font-semibold">
                            <Mail className="text-meevent-ink size-4" aria-hidden="true" /> Correo
                            de acceso
                        </h2>
                        <p className="text-sm wrap-anywhere text-neutral-600">{session?.email}</p>
                        <Link
                            href="/organizador/ajustes"
                            className="text-meevent-ink inline-flex min-h-9 items-center text-sm font-medium hover:underline"
                        >
                            Ir a ajustes de cuenta
                        </Link>
                    </section>
                </div>
                <OrganizerProfileForm
                    key={JSON.stringify(review)}
                    profile={profile}
                    review={review}
                />
            </div>
        </div>
    );
}
