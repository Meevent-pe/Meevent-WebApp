"use client";
import { KeyRound, Link2, LogOut, ShieldCheck, CircleCheck } from "lucide-react";
import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { accountPasswordAction, linkGoogleAction } from "@/features/auth/actions/account.actions";
import { logoutAction } from "@/features/auth/actions/auth.actions";
import { GoogleAuthButton } from "@/features/auth/components/google-auth-button";
import { PasswordInput } from "@/features/auth/components/password-input";
import { AccountSection } from "@/shared/components/forms/account-section";
import { FormField } from "@/shared/components/forms/form-field";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { SubmitButton } from "@/shared/components/forms/submit-button";
import { Button } from "@/shared/components/ui/button";
import type { ActionResult } from "@/shared/types/action-result.types";

export function AccountSettingsForm({
    enabledMethods,
}: {
    enabledMethods: ("PASSWORD" | "GOOGLE")[];
}) {
    const [credential, setCredential] = useState("");
    const [passwordResult, setPasswordResult] = useState<ActionResult>();
    const [googleResult, setGoogleResult] = useState<ActionResult>();
    const [sessionResult, setSessionResult] = useState<ActionResult>();
    const [confirmAll, setConfirmAll] = useState(false);
    const [pending, startTransition] = useTransition();
    const router = useRouter();
    const hasPassword = enabledMethods.includes("PASSWORD");
    const hasGoogle = enabledMethods.includes("GOOGLE");
    const receiveCredential = useCallback((value: string) => {
        setCredential(value);
        setGoogleResult(undefined);
    }, []);
    useEffect(() => {
        if (!credential) return;
        const timer = setTimeout(() => setCredential(""), 5 * 60 * 1000);
        return () => clearTimeout(timer);
    }, [credential]);
    async function complete(
        action: Promise<ActionResult>,
        setResult: (value: ActionResult) => void,
        form: HTMLFormElement
    ) {
        try {
            const response = await action;
            setResult(response);
            if (response.success) {
                form.reset();
                router.refresh();
            }
        } catch {
            setResult({
                success: false,
                message: "No se pudo completar el cambio. Intenta nuevamente.",
            });
        } finally {
            setCredential("");
        }
    }
    const proof = (
        <div className="space-y-3 rounded-xl bg-neutral-50 p-4">
            <p className="text-sm leading-6 text-neutral-600">
                Confirma la cuenta Google del mismo correo. Por seguridad, esta confirmación dura
                hasta 5 minutos.
            </p>
            <GoogleAuthButton onCredential={receiveCredential} disabled={pending} />
            {credential && (
                <p
                    className="flex items-center gap-2 text-xs font-medium text-emerald-700"
                    role="status"
                >
                    <CircleCheck className="size-4" aria-hidden="true" />
                    Confirmación recibida. Ya puedes guardar el cambio.
                </p>
            )}
        </div>
    );
    async function logout(all: boolean) {
        setSessionResult(undefined);
        try {
            const response = await logoutAction(all);
            setSessionResult(response);
            if (response.success) {
                router.replace("/iniciar-sesion");
                router.refresh();
            }
        } catch {
            setSessionResult({
                success: false,
                message: "No pudimos cerrar la sesión en el servidor. Intenta nuevamente.",
            });
        }
    }
    return (
        <div className="space-y-6">
            {hasGoogle && googleResult?.success && (
                <FormAlert type="success" message={googleResult.message} />
            )}
            <div className="grid gap-3 sm:grid-cols-2">
                {[
                    { name: "Contraseña", active: hasPassword, Icon: KeyRound },
                    { name: "Google", active: hasGoogle, Icon: Link2 },
                ].map(({ name, active, Icon }) => (
                    <div
                        key={name}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-4"
                    >
                        <span className="flex items-center gap-3 text-sm font-medium">
                            <Icon className="text-meevent-primary size-5" aria-hidden="true" />
                            {name}
                        </span>
                        <span
                            className={
                                active
                                    ? "rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700"
                                    : "rounded-full bg-neutral-100 px-3 py-1 text-xs text-neutral-500"
                            }
                        >
                            {active ? "Habilitado" : "Sin habilitar"}
                        </span>
                    </div>
                ))}
            </div>
            <AccountSection
                title={hasPassword ? "Tu contraseña" : "Habilita una contraseña"}
                description={
                    hasPassword
                        ? "Actualízala sin perder tus otros métodos de acceso."
                        : "Podrás entrar con Google o con tu correo y contraseña."
                }
                icon={<KeyRound className="size-5" />}
            >
                <form
                    noValidate
                    className="space-y-5"
                    onSubmit={(e) => {
                        e.preventDefault();
                        const element = e.currentTarget;
                        const data = new FormData(element);
                        setPasswordResult(undefined);
                        startTransition(() =>
                            complete(
                                accountPasswordAction({
                                    newPassword: data.get("newPassword"),
                                    confirmPassword: data.get("confirmPassword"),
                                    currentPassword: hasPassword
                                        ? data.get("currentPassword")
                                        : undefined,
                                    googleIdToken: !hasPassword ? credential : undefined,
                                }),
                                setPasswordResult,
                                element
                            )
                        );
                    }}
                >
                    <fieldset disabled={pending} className="space-y-5">
                        {!hasPassword && proof}
                        {hasPassword && (
                            <FormField
                                id="currentPassword"
                                label="Contraseña actual"
                                error={passwordResult?.fieldErrors?.currentPassword}
                            >
                                <PasswordInput
                                    id="currentPassword"
                                    name="currentPassword"
                                    autoComplete="current-password"
                                    aria-invalid={!!passwordResult?.fieldErrors?.currentPassword}
                                    aria-describedby={
                                        passwordResult?.fieldErrors?.currentPassword
                                            ? "currentPassword-error"
                                            : undefined
                                    }
                                />
                            </FormField>
                        )}
                        <div className="grid gap-5 sm:grid-cols-2">
                            <FormField
                                id="settingsPassword"
                                label="Nueva contraseña"
                                error={passwordResult?.fieldErrors?.newPassword}
                                hint="8 caracteres o más, mayúscula, minúscula, número y símbolo @ # $ % ^ & + =. Máximo 72 bytes UTF-8."
                            >
                                <PasswordInput
                                    id="settingsPassword"
                                    name="newPassword"
                                    autoComplete="new-password"
                                    aria-invalid={!!passwordResult?.fieldErrors?.newPassword}
                                    aria-describedby={
                                        passwordResult?.fieldErrors?.newPassword
                                            ? "settingsPassword-error"
                                            : "settingsPassword-hint"
                                    }
                                />
                            </FormField>
                            <FormField
                                id="settingsConfirm"
                                label="Confirmar contraseña"
                                error={passwordResult?.fieldErrors?.confirmPassword}
                            >
                                <PasswordInput
                                    id="settingsConfirm"
                                    name="confirmPassword"
                                    autoComplete="new-password"
                                    aria-invalid={!!passwordResult?.fieldErrors?.confirmPassword}
                                    aria-describedby={
                                        passwordResult?.fieldErrors?.confirmPassword
                                            ? "settingsConfirm-error"
                                            : undefined
                                    }
                                />
                            </FormField>
                        </div>
                        <p className="text-xs leading-5 text-neutral-500">
                            Al guardar, se cerrarán tus sesiones anteriores. Permanecerás conectado
                            en este dispositivo.
                        </p>
                        {passwordResult && (
                            <FormAlert
                                type={passwordResult.success ? "success" : "error"}
                                message={passwordResult.message}
                                traceId={passwordResult.traceId}
                            />
                        )}
                        <SubmitButton
                            appearance="auth"
                            pending={pending}
                            disabled={!hasPassword && !credential}
                            className="sm:w-auto"
                        >
                            Guardar contraseña
                        </SubmitButton>
                    </fieldset>
                </form>
            </AccountSection>
            {!hasGoogle && hasPassword && (
                <AccountSection
                    title="Conecta tu cuenta Google"
                    description="Un acceso más rápido, con la misma cuenta de Meevent."
                    icon={<Link2 className="size-5" />}
                >
                    <form
                        noValidate
                        className="space-y-5"
                        onSubmit={(e) => {
                            e.preventDefault();
                            const element = e.currentTarget;
                            const data = new FormData(element);
                            setGoogleResult(undefined);
                            startTransition(() =>
                                complete(
                                    linkGoogleAction({
                                        credential,
                                        currentPassword: data.get("currentPassword"),
                                    }),
                                    setGoogleResult,
                                    element
                                )
                            );
                        }}
                    >
                        <fieldset disabled={pending} className="space-y-5">
                            {proof}
                            <FormField
                                id="linkPassword"
                                label="Confirma tu contraseña actual"
                                error={googleResult?.fieldErrors?.currentPassword}
                            >
                                <PasswordInput
                                    id="linkPassword"
                                    name="currentPassword"
                                    autoComplete="current-password"
                                    aria-invalid={!!googleResult?.fieldErrors?.currentPassword}
                                    aria-describedby={
                                        googleResult?.fieldErrors?.currentPassword
                                            ? "linkPassword-error"
                                            : undefined
                                    }
                                />
                            </FormField>
                            <p className="text-xs text-neutral-500">
                                Conservarás tu contraseña. Las sesiones anteriores se cerrarán al
                                vincular Google.
                            </p>
                            {googleResult && (
                                <FormAlert
                                    type={googleResult.success ? "success" : "error"}
                                    message={googleResult.message}
                                    traceId={googleResult.traceId}
                                />
                            )}
                            <SubmitButton
                                appearance="auth"
                                pending={pending}
                                disabled={!credential}
                                className="sm:w-auto"
                            >
                                Vincular Google
                            </SubmitButton>
                        </fieldset>
                    </form>
                </AccountSection>
            )}
            <AccountSection
                title="Controla tus sesiones"
                description="Si usaste un equipo compartido, puedes cerrar el acceso en todos tus dispositivos."
                icon={<ShieldCheck className="size-5" />}
            >
                <div className="space-y-4">
                    <div className="flex flex-wrap gap-3">
                        <Button
                            variant="outline"
                            className="h-11 rounded-full"
                            disabled={pending}
                            onClick={() => startTransition(() => logout(false))}
                        >
                            <LogOut className="size-4" aria-hidden="true" />
                            Cerrar esta sesión
                        </Button>
                        <Button
                            variant="ghost"
                            className="h-11 rounded-full text-red-700 hover:bg-red-50"
                            disabled={pending}
                            onClick={() => setConfirmAll(true)}
                        >
                            Cerrar todas las sesiones
                        </Button>
                    </div>
                    {confirmAll && (
                        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                            <p className="text-sm text-amber-900">
                                Se cerrará tu sesión aquí y en los demás dispositivos. ¿Quieres
                                continuar?
                            </p>
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    disabled={pending}
                                    className="rounded-full bg-neutral-950 hover:bg-neutral-800"
                                    onClick={() => startTransition(() => logout(true))}
                                >
                                    {pending ? "Cerrando…" : "Sí, cerrar todas"}
                                </Button>
                                <Button
                                    variant="outline"
                                    disabled={pending}
                                    className="rounded-full"
                                    onClick={() => setConfirmAll(false)}
                                >
                                    Cancelar
                                </Button>
                            </div>
                        </div>
                    )}
                    {sessionResult && (
                        <FormAlert
                            type={sessionResult.success ? "success" : "error"}
                            message={sessionResult.message}
                            traceId={sessionResult.traceId}
                        />
                    )}
                    <p className="text-xs leading-5 text-neutral-500">
                        Por ahora no es posible eliminar un método de acceso habilitado.
                    </p>
                </div>
            </AccountSection>
        </div>
    );
}
