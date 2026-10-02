import { AuthCard } from "@/features/auth/components/auth-card";
import { ResendVerificationForm } from "@/features/auth/components/resend-verification-form";
export default function ResendVerificationPage() {
    return (
        <AuthCard
            title="Reenviar verificación"
            description="¿No recibiste el correo o tu enlace venció? Solicita uno nuevo para activar tu cuenta."
        >
            <ResendVerificationForm />
        </AuthCard>
    );
}
