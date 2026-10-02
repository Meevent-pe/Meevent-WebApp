import { AuthPageShell } from "@/features/auth/components/auth-page-shell";
import { LoginForm } from "@/features/auth/components/login-form";

interface LoginViewProps {
    initialMessage?: string;
    redirectTo?: string;
}

export function LoginView({ initialMessage, redirectTo }: LoginViewProps) {
    return (
        <AuthPageShell
            heroSrc="/auth/login-hero.png"
            heroAlt="Asistente disfrutando de un concierto"
        >
            <div className="flex min-h-0 w-full flex-1 flex-col gap-8">
                <header className="flex h-[72px] shrink-0 flex-col items-center justify-center gap-2.5 p-2.5 text-center">
                    <h1 className="h-10 text-[32px] leading-10 font-medium tracking-[-0.035em]">
                        Iniciar Sesión
                    </h1>
                    <p className="text-sm leading-none">
                        Inicia sesión en tu cuenta para continuar
                    </p>
                </header>

                <LoginForm initialMessage={initialMessage} redirectTo={redirectTo} />
            </div>
        </AuthPageShell>
    );
}
