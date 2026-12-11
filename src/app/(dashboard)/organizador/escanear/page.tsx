import { redirect } from "next/navigation";
import { privatePage } from "@/features/admissions/components/journey-ui";
import { FullScreenScanner } from "@/features/admissions/components/scanner";
import { requireJourneySession } from "@/features/admissions/server/access.server";

export const metadata = { ...privatePage, title: "Escanear QR | Meevent" };

export default async function OrganizerScannerPage() {
    const session = await requireJourneySession("/organizador/escanear");
    if (session.role !== "ORGANIZER") redirect("/organizador/activacion");

    return <FullScreenScanner backHref="/organizador/resumen" />;
}
