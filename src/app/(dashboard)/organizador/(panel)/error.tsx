"use client";
import Link from "next/link";
import { OrganizerRouteState } from "@/features/organizer/components/organizer-route-state";
import { Button, buttonVariants } from "@/shared/components/ui/button";
export default function OrganizerError({ reset }: { reset: () => void }) {
    return (
        <OrganizerRouteState
            title="No pudimos cargar el panel"
            description="Intenta cargar esta página de nuevo o vuelve al resumen."
        >
            <Button onClick={reset}>Reintentar</Button>
            <Link href="/organizador/resumen" className={buttonVariants({ variant: "outline" })}>
                Ir al resumen
            </Link>
        </OrganizerRouteState>
    );
}
