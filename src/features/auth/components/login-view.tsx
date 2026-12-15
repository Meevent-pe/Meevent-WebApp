import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { LoginForm } from "@/features/auth/components/login-form";

interface LoginViewProps {
    initialMessage?: string;
    redirectTo?: string;
}

export function LoginView({ initialMessage, redirectTo }: LoginViewProps) {
    return (
        <AuthPageShell
            heroSrc="/auth/login-hero.webp"
            heroAlt="Asistente disfrutando de un concierto"
            showEventStories
        >
            <div className="w-full space-y-5 sm:space-y-6">
                <header className="space-y-1.5 text-center lg:text-left">
                    <h1 className="text-3xl leading-tight font-bold tracking-[-0.04em] sm:text-4xl">
                        Iniciar sesión
                    </h1>
                    <p className="text-sm leading-relaxed text-[#624954]">
                        Accede a tus entradas y a tu cuenta de Meevent.
                    </p>
                </header>

                <LoginForm initialMessage={initialMessage} redirectTo={redirectTo} />
            </div>
        </AuthPageShell>
    );
}
