import type { Metadata } from "next";
import { getAuthLinkToken } from "@/features/auth/server/auth-link.server";

import { VerifyEmailView } from "@/features/auth/components/verify-email-view";

export const metadata: Metadata = {
    title: "Verificar correo",
};

interface VerifyEmailPageProps {
    searchParams: Promise<{
        solicitud?: string;
    }>;
}

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
    const { solicitud } = await searchParams;
    const requestId = (await getAuthLinkToken("verify", solicitud)) ? solicitud : undefined;

    return <VerifyEmailView key={requestId} requestId={requestId} />;
}
