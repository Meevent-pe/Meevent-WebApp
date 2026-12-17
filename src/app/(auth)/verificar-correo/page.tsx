import type { Metadata } from "next";
import { getAuthLinkToken, readVerifiedLink } from "@/features/auth/server/auth-link.server";
import { getSession } from "@/features/auth/session.server";
import { eventReturnPath, getAuthenticatedHome } from "@/features/auth/lib/auth-navigation";
import { AuthWelcomeView } from "@/features/auth/components/auth-welcome-view";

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
    const receipt = await readVerifiedLink(solicitud);
    if (receipt) {
        const session = await getSession();
        if (session) {
            return (
                <AuthWelcomeView
                    redirectTo={eventReturnPath(receipt.next) ?? getAuthenticatedHome(session.role)}
                />
            );
        }
    }
    const requestId = (await getAuthLinkToken("verify", solicitud)) ? solicitud : undefined;

    return <VerifyEmailView key={requestId} requestId={requestId} />;
}
