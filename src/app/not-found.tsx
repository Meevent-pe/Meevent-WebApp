import Link from "next/link";
import { AccountJourney, JourneyEmpty } from "@/features/admissions/components/journey-ui";
import { buttonVariants } from "@/shared/components/ui/button";

export default function NotFound() {
    return (
        <AccountJourney>
            <h1 className="sr-only">Página no encontrada</h1>
            <JourneyEmpty
                title="Página no encontrada"
                action={
                    <Link href="/" className={buttonVariants()}>
                        Explorar eventos
                    </Link>
                }
            >
                <p>
                    El enlace puede haber cambiado. Vuelve al catálogo para encontrar eventos en
                    Meevent.
                </p>
            </JourneyEmpty>
        </AccountJourney>
    );
}
