import type { Metadata } from "next";

import { VerifyEmailView } from "@/features/auth/components/verify-email-view";

export const metadata: Metadata = {
    title: "Verificar correo",
};

interface VerifyEmailPageProps {
    searchParams: Promise<{
        token?: string;
    }>;
}

export default async function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
    const { token } = await searchParams;

    return <VerifyEmailView token={token} />;
}
