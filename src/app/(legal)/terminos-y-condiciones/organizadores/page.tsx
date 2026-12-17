import { LegalPage, legalMetadata } from "@/features/legal/legal-page";

export const metadata = legalMetadata("organizadores");

export default function Page() {
    return <LegalPage id="organizadores" />;
}
