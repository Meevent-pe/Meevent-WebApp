"use client";

import { Button } from "@/shared/components/ui/button";
import { JourneyError } from "@/features/admissions/components/journey-ui";

export default function AccountError({ reset }: { reset: () => void }) {
    return (
        <>
            <JourneyError />
            <Button type="button" onClick={reset}>
                Reintentar
            </Button>
        </>
    );
}
