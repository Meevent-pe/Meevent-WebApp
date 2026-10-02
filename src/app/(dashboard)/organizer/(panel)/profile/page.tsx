import { requireOrganizerProfile } from "@/features/organizer/server/current-profile.server";
import { OrganizerProfileForm } from "@/features/organizer/components/organizer-profile-form";

export const metadata = {
    title: "Perfil del organizador | Meevent",
    robots: { index: false, follow: false },
};
export default async function OrganizerProfilePage() {
    const profile = await requireOrganizerProfile();
    return (
        <div className="space-y-7">
            <header>
                <p className="text-meevent-primary text-sm font-medium">Tu organización</p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                    Mi perfil de organizador
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">
                    Cuenta quién eres y cómo contactarte. Completa los datos necesarios para crear
                    tu primer evento.
                </p>
            </header>
            <OrganizerProfileForm profile={profile} />
        </div>
    );
}
