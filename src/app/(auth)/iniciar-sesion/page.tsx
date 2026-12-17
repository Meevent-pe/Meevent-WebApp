import type { Metadata } from "next";
import { GoogleOAuthProvider } from "@/features/auth/components/google-oauth-provider";

import { LoginView } from "@/features/auth/components/login-view";
import { journeyReturnPath } from "@/features/auth/lib/auth-navigation";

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
    const redirectTo = journeyReturnPath(next);

    const initialMessage =
        passwordReset === "success"
            ? "Tu contraseña fue actualizada. Ya puedes iniciar sesión."
            : undefined;

    return (
        <GoogleOAuthProvider>
            <LoginView initialMessage={initialMessage} redirectTo={redirectTo} />
        </GoogleOAuthProvider>
    );
}
