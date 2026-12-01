import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { EventCreateForm } from "@/features/events/components/event-create-form";
import { QuickDraftForm } from "@/features/events/components/quick-draft-form";
import { requireOrganizerProfile } from "@/features/organizer/server/current-profile.server";

export const metadata: Metadata = {
    title: "Crear evento | Meevent",
    robots: { index: false, follow: false },
};

export default async function CreateEventPage() {
    await requireOrganizerProfile();
    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <header>
                <Link
                    href="/organizador/eventos"
                    className="inline-flex items-center gap-1.5 text-sm text-neutral-600 hover:text-neutral-950"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Volver a eventos
                </Link>
                <p className="text-meevent-primary mt-5 text-sm font-medium">Organización</p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
                    Crear evento
                </h1>
                <p className="mt-2 text-sm leading-6 text-neutral-600">
                    El evento se guardará inicialmente como borrador para que puedas completar su
                    configuración antes de publicarlo.
                </p>
            </header>

            <QuickDraftForm />
            <details>
                <summary className="cursor-pointer font-medium">
                    O completar los datos del evento ahora
                </summary>
                <div className="mt-4">
                    <EventCreateForm />
                </div>
            </details>
        </div>
    );
}
