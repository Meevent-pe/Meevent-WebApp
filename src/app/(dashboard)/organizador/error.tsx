"use client";

import Link from "next/link";
import { OrganizerRouteState } from "@/features/organizer/components/organizer-route-state";
import { Button, buttonVariants } from "@/shared/components/ui/button";

export default function OrganizerShellError({ reset }: { reset: () => void }) {
    return (
        <main id="contenido-principal" tabIndex={-1} className="mx-auto grid min-h-dvh max-w-5xl content-center px-5 py-8 sm:px-8">
            <OrganizerRouteState
                title="No pudimos abrir el panel de organizador"
                description="Intenta abrirlo nuevamente en unos momentos."
            >
                <Button onClick={reset}>Reintentar</Button>
                <Link href="/" className={buttonVariants({ variant: "outline" })}>
                    Volver al inicio
                </Link>
            </OrganizerRouteState>
        </main>
    );
}
