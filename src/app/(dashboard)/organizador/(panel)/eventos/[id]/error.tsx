"use client";

import { OrganizerRouteState } from "@/features/organizer/components/organizer-route-state";
import { Button } from "@/shared/components/ui/button";

export default function EventPageError({ reset }: { reset: () => void }) {
    return (
        <OrganizerRouteState
            title="No pudimos cargar esta sección"
            description="Intenta nuevamente o abre otra pestaña del evento."
        >
            <Button onClick={reset}>Reintentar</Button>
        </OrganizerRouteState>
    );
}
