import { AuthCard } from "@/features/auth/components/auth-card";
import { ResendVerificationForm } from "@/features/auth/components/resend-verification-form";
export default function ResendVerificationPage() {
    return (
        <AuthCard
            title="Reenviar verificación"
            description="La respuesta no revela si el correo existe. El envío está sujeto a un tiempo de espera."
        >
            <ResendVerificationForm />
        </AuthCard>
    );
}
