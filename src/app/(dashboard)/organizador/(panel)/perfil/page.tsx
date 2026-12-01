import { requireOrganizerProfile } from "@/features/organizer/server/current-profile.server";
import { OrganizerProfileForm } from "@/features/organizer/components/organizer-profile-form";
import { OrganizerReview } from "@/features/organizer/components/organizer-review";
import { organizerApi } from "@/features/organizer/server/organizer-api.server";
import { getSession } from "@/features/auth/session.server";

export const metadata = {
    title: "Perfil del organizador | Meevent",
    robots: { index: false, follow: false },
};
export default async function OrganizerProfilePage() {
    const profile = await requireOrganizerProfile();
    const session = await getSession();
    const review = await organizerApi.review(session!.accessToken);
    return (
        <div className="space-y-7">
            <header>
                <p className="text-meevent-primary text-sm font-medium">Tu organización</p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                    Mi perfil de organizador
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">
                    Prepara tu identidad para solicitar publicación. Puedes crear borradores
                    mientras completas el perfil.
                </p>
            </header>
            <OrganizerReview review={review} />
            <OrganizerProfileForm key={JSON.stringify(review)} profile={profile} review={review} />
        </div>
    );
}
