import type { Metadata } from "next";

import { LoginView } from "@/features/auth/components/login-view";

export const metadata: Metadata = {
    title: "Iniciar sesión",
};

interface LoginPageProps {
    searchParams: Promise<{
        passwordReset?: string;
        next?: string;
    }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
    const { passwordReset, next } = await searchParams;
    const redirectTo =
        next === "/organizer/onboarding" ||
        next === "/organizer/dashboard" ||
        next === "/account/settings"
            ? next
            : undefined;

    const initialMessage =
        passwordReset === "success"
            ? "Tu contraseña fue actualizada. Ya puedes iniciar sesión."
            : undefined;

    return <LoginView initialMessage={initialMessage} redirectTo={redirectTo} />;
}
