import Image from "next/image";
import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { ResendVerificationForm } from "@/features/auth/components/resend-verification-form";
export default function ResendVerificationPage() {
    return (
        <AuthPageShell
            heroSrc="/auth/verification-hero.webp"
            heroAlt="Asistentes disfrutando de un evento"
            backHref="/iniciar-sesion"
        >
            <div className="flex w-full flex-1 flex-col items-center gap-10 pb-2">
                <h1 className="text-[32px] leading-10 font-medium">Verificación</h1>
                <Image src="/auth/send-mail.svg" alt="" width={92} height={92} />
                <p className="text-center text-base leading-6">
                    Compártenos nuevamente tu correo para enviarte el mensaje de verificación de
                    cuenta.
                </p>
                <ResendVerificationForm />
            </div>
        </AuthPageShell>
    );
}
