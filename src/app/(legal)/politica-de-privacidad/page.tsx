import { LegalPage, legalMetadata } from "@/features/legal/legal-page";

export const metadata = legalMetadata("privacidad");

export default function Page() {
    return <LegalPage id="privacidad" />;
}
