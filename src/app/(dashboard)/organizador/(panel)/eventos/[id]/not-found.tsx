import Link from "next/link";
import { OrganizerRouteState } from "@/features/organizer/components/organizer-route-state";
import { buttonVariants } from "@/shared/components/ui/button";

export default function OrganizerEventNotFound() {
    return (
        <OrganizerRouteState
            title="Contenido no disponible"
            description="El evento o el registro solicitado ya no está disponible para tu cuenta."
        >
            <Link href="/organizador/eventos" className={buttonVariants({ variant: "outline" })}>
                Volver a Mis eventos
            </Link>
        </OrganizerRouteState>
    );
}
