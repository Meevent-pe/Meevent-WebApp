import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export function ForgotPasswordView() {
    return (
        <AuthPageShell
            heroSrc="/auth/forgot-password-hero.webp"
            heroAlt="Asistente disfrutando de un evento"
            backHref="/iniciar-sesion"
            showEventStories
        >
            <ForgotPasswordForm />
        </AuthPageShell>
    );
}
