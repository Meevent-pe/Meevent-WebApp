import { Landmark } from "lucide-react";
import { requireJourneySession } from "@/features/admissions/server/access.server";
import {
    JourneyBack,
    JourneyHeading,
    panel,
    privatePage,
} from "@/features/admissions/components/journey-ui";
import { PayoutAccountForm } from "@/features/admissions/components/door-operations";

export const metadata = { ...privatePage, title: "Datos de abono | Meevent" };

export default async function PayoutSettings() {
    await requireJourneySession("/organizador/resultados/datos-de-abono");
    return (
        <div className="space-y-6">
            <JourneyBack href="/organizador/resultados">Resultados</JourneyBack>
            <JourneyHeading
                icon={<Landmark className="size-5" aria-hidden="true" />}
                title="Datos de abono"
            >
                <p className="text-sm text-neutral-600">
                    Indica la cuenta bancaria donde Meevent debe realizar tus abonos.
                </p>
            </JourneyHeading>
            <section className={panel}>
                <PayoutAccountForm />
            </section>
        </div>
    );
}
