import { LegalPage, legalMetadata } from "@/features/legal/legal-page";

export const metadata = legalMetadata("general");

export default function Page() {
    return <LegalPage id="general" />;
}
