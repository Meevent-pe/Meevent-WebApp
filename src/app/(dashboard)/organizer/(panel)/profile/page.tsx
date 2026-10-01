import { requireOrganizerProfile } from "@/features/organizer/server/current-profile.server";
import { OrganizerProfileForm } from "@/features/organizer/components/organizer-profile-form";

export const metadata = {
    title: "Perfil del organizador | Meevent",
    robots: { index: false, follow: false },
};
export default async function OrganizerProfilePage() {
    const profile = await requireOrganizerProfile();
    return (
        <div className="mx-auto max-w-2xl space-y-6">
            <h1 className="text-2xl font-semibold">Completa tu perfil de organizador</h1>
            <OrganizerProfileForm profile={profile} />
        </div>
    );
}
