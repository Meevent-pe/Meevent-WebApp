"use client";
import { CircleCheck, CircleHelp, KeyRound, Link2, LogOut, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState, useTransition, type ComponentProps } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { accountPasswordAction, linkGoogleAction } from "@/features/auth/actions/account.actions";
import { logoutAction } from "@/features/auth/actions/auth.actions";
import { GoogleAuthButton } from "@/features/auth/components/google-auth-button";
import { PasswordInput } from "@/features/auth/components/password-input";
import { AccountSection } from "@/shared/components/forms/account-section";
import { ActionConfirmation } from "@/shared/components/forms/action-confirmation";
import { FormField } from "@/shared/components/forms/form-field";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { SubmitButton } from "@/shared/components/forms/submit-button";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { Button } from "@/shared/components/ui/button";
import {
    Popover,
    PopoverContent,
    PopoverTitle,
    PopoverTrigger,
} from "@/shared/components/ui/popover";
import type { ActionResult } from "@/shared/types/action-result.types";
import { cn } from "@/shared/lib/utils";

function AccessSection({
    dashboard,
    title,
    description,
    icon,
    children,
    pending,
    onClose,
}: ComponentProps<typeof AccountSection> & {
    dashboard: boolean;
    pending: boolean;
    onClose: () => void;
}) {
    if (!dashboard) {
        return (
            <AccountSection title={title} description={description} icon={icon}>
                {children}
            </AccountSection>
        );
    }
    return (
        <Accordion
            type="single"
            collapsible
            onValueChange={(value) => {
                if (!value) onClose();
            }}
        >
            <AccordionItem
                value="edit"
                className="rounded-lg border border-neutral-200 bg-white last:border-b"
            >
                <AccordionTrigger
                    disabled={pending}
                    className="items-center gap-3 px-4 py-4 hover:bg-rose-50/50 hover:no-underline sm:px-5"
                >
                    <span
                        className="text-meevent-ink grid size-9 shrink-0 place-items-center rounded-lg bg-rose-50"
                        aria-hidden="true"
                    >
                        {icon}
                    </span>
                    <span className="min-w-0 flex-1 text-base font-semibold">{title}</span>
                </AccordionTrigger>
                <AccordionContent className="border-t border-neutral-100 px-4 py-4 sm:px-5">
                    {children}
                </AccordionContent>
            </AccordionItem>
        </Accordion>
    );
}

function PasswordRequirements({ compact = false }: { compact?: boolean }) {
    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-meevent-ink gap-1.5 px-1.5"
                >
                    <CircleHelp className="size-4" aria-hidden="true" /> Requisitos de contraseña
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align="start"
                side={compact ? "top" : "bottom"}
                className="space-y-2 text-sm"
            >
                <PopoverTitle>Requisitos de contraseña</PopoverTitle>
                <ul className="list-disc space-y-1 pl-4 text-neutral-700">
                    <li>Al menos 8 caracteres.</li>
                    <li>Una mayúscula, una minúscula y un número.</li>
                    <li>
                        Uno de estos símbolos <span className="font-mono">@ # $ % ^ &amp; + =</span>
                    </li>
                </ul>
            </PopoverContent>
        </Popover>
    );
}

export function AccountSettingsForm({
    enabledMethods,
    dashboard = false,
    compactPasswordHelp = false,
}: {
    enabledMethods: ("PASSWORD" | "GOOGLE")[];
    dashboard?: boolean;
    compactPasswordHelp?: boolean;
}) {
    const [credential, setCredential] = useState("");
    const [passwordResult, setPasswordResult] = useState<ActionResult>();
    const [googleResult, setGoogleResult] = useState<ActionResult>();
    const [sessionResult, setSessionResult] = useState<ActionResult>();
    const [sessionTarget, setSessionTarget] = useState<"current" | "all" | null>(null);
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
        form: HTMLFormElement,
        toastId: string
    ) {
        try {
            const response = await action;
            setResult(response);
            if (dashboard) {
                if (response.success) toast.success(response.message, { id: toastId });
                else if (Object.keys(response.fieldErrors ?? {}).length)
                    toast.message("Revisa los campos señalados.", { id: toastId });
                else toast.error(response.message, { id: toastId });
            }
            if (response.success) {
                form.reset();
                router.refresh();
            }
        } catch {
            const failure = {
                success: false,
                message: "No se pudo completar el cambio. Intenta nuevamente.",
            };
            setResult(failure);
            if (dashboard) toast.error(failure.message, { id: toastId });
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
            if (!dashboard) setSessionResult(response);
            if (response.success) {
                router.replace("/iniciar-sesion");
                router.refresh();
            } else if (dashboard) toast.error(response.message);
        } catch {
            const failure = {
                success: false,
                message: "No pudimos cerrar la sesión en el servidor. Intenta nuevamente.",
            };
            if (dashboard) toast.error(failure.message);
            else setSessionResult(failure);
        }
    }
    return (
        <div className={dashboard ? "space-y-4" : "space-y-6"}>
            {!dashboard && hasGoogle && googleResult?.success && (
                <FormAlert type="success" message={googleResult.message} />
            )}
            {!dashboard && (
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
            )}
            <AccessSection
                dashboard={dashboard}
                pending={pending}
                onClose={() => {
                    if (!hasPassword) setCredential("");
                    setPasswordResult(undefined);
                    toast.dismiss("account-password");
                }}
                title={
                    hasPassword
                        ? dashboard
                            ? "Cambiar contraseña"
                            : "Tu contraseña"
                        : dashboard
                          ? "Habilitar contraseña"
                          : "Habilita una contraseña"
                }
                description={
                    hasPassword
                        ? "Actualízala sin perder tus otros métodos de acceso."
                        : "Podrás entrar con Google o con tu correo y contraseña."
                }
                icon={<KeyRound className="size-5" />}
            >
                <form
                    noValidate
                    className={cn(
                        dashboard ? "@container/password" : "space-y-5",
                        compactPasswordHelp && "[&_[data-slot=input]]:rounded-lg!"
                    )}
                    onSubmit={(e) => {
                        e.preventDefault();
                        const element = e.currentTarget;
                        const data = new FormData(element);
                        if (!dashboard) setPasswordResult(undefined);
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
                                element,
                                "account-password"
                            )
                        );
                    }}
                >
                    <fieldset disabled={pending} className={dashboard ? "space-y-4" : "space-y-5"}>
                        {!hasPassword && proof}
                        {(hasPassword || (dashboard && !compactPasswordHelp)) && (
                            <div
                                className={
                                    compactPasswordHelp
                                        ? "max-w-sm"
                                        : dashboard
                                          ? "grid items-start gap-3 @md/password:grid-cols-2 @md/password:gap-4"
                                          : undefined
                                }
                            >
                                {hasPassword && (
                                    <FormField
                                        id="currentPassword"
                                        className={dashboard ? "min-w-0" : undefined}
                                        label="Contraseña actual"
                                        error={passwordResult?.fieldErrors?.currentPassword}
                                    >
                                        <PasswordInput
                                            id="currentPassword"
                                            name="currentPassword"
                                            autoComplete="current-password"
                                            aria-invalid={
                                                !!passwordResult?.fieldErrors?.currentPassword
                                            }
                                            aria-describedby={
                                                passwordResult?.fieldErrors?.currentPassword
                                                    ? "currentPassword-error"
                                                    : undefined
                                            }
                                        />
                                    </FormField>
                                )}
                                {dashboard && !compactPasswordHelp && (
                                    <div className="rounded-md bg-neutral-50 px-3 pt-1 pb-2">
                                        <PasswordRequirements />
                                        <p className="px-1.5 text-xs leading-5 text-neutral-600">
                                            Al guardar, solo seguirá abierta esta sesión.
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                        <div
                            className={
                                dashboard
                                    ? "grid gap-4 @md/password:grid-cols-2"
                                    : "grid gap-5 sm:grid-cols-2"
                            }
                        >
                            <FormField
                                id="settingsPassword"
                                label="Nueva contraseña"
                                error={passwordResult?.fieldErrors?.newPassword}
                                hint={
                                    dashboard
                                        ? undefined
                                        : "8 caracteres o más, mayúscula, minúscula, número y símbolo @ # $ % ^ & + =. Máximo 72 bytes UTF-8."
                                }
                            >
                                <PasswordInput
                                    id="settingsPassword"
                                    name="newPassword"
                                    autoComplete="new-password"
                                    aria-invalid={!!passwordResult?.fieldErrors?.newPassword}
                                    aria-describedby={
                                        passwordResult?.fieldErrors?.newPassword
                                            ? "settingsPassword-error"
                                            : dashboard
                                              ? undefined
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
                        {compactPasswordHelp && (
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                <PasswordRequirements compact />
                                <p className="text-xs leading-5 text-neutral-600">
                                    Al guardar, solo seguirá abierta esta sesión.
                                </p>
                            </div>
                        )}
                        {!dashboard && (
                            <p className="text-xs leading-5 text-neutral-500">
                                Al guardar, se cerrarán tus sesiones anteriores. Permanecerás
                                conectado en este dispositivo.
                            </p>
                        )}
                        {!dashboard && passwordResult && (
                            <FormAlert
                                type={passwordResult.success ? "success" : "error"}
                                message={passwordResult.message}
                                traceId={passwordResult.traceId}
                            />
                        )}
                        <SubmitButton
                            appearance={dashboard ? undefined : "auth"}
                            pending={pending}
                            disabled={!hasPassword && !credential}
                            className={cn(
                                "sm:w-auto",
                                dashboard && "bg-meevent-ink hover:bg-meevent-ink/90"
                            )}
                        >
                            Guardar contraseña
                        </SubmitButton>
                    </fieldset>
                </form>
            </AccessSection>
            {!hasGoogle && hasPassword && (
                <AccessSection
                    dashboard={dashboard}
                    pending={pending}
                    onClose={() => {
                        setCredential("");
                        setGoogleResult(undefined);
                        toast.dismiss("account-google");
                    }}
                    title={dashboard ? "Vincular Google" : "Conecta tu cuenta Google"}
                    description="Un acceso más rápido, con la misma cuenta de Meevent."
                    icon={
                        dashboard ? (
                            <Image src="/auth/google.svg" alt="" width={18} height={18} />
                        ) : (
                            <Link2 className="size-5" />
                        )
                    }
                >
                    <form
                        noValidate
                        className={dashboard ? "max-w-md space-y-4" : "space-y-5"}
                        onSubmit={(e) => {
                            e.preventDefault();
                            const element = e.currentTarget;
                            const data = new FormData(element);
                            if (!dashboard) setGoogleResult(undefined);
                            startTransition(() =>
                                complete(
                                    linkGoogleAction({
                                        credential,
                                        currentPassword: data.get("currentPassword"),
                                    }),
                                    setGoogleResult,
                                    element,
                                    "account-google"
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
                            {!dashboard && googleResult && (
                                <FormAlert
                                    type={googleResult.success ? "success" : "error"}
                                    message={googleResult.message}
                                    traceId={googleResult.traceId}
                                />
                            )}
                            <SubmitButton
                                appearance={dashboard ? undefined : "auth"}
                                pending={pending}
                                disabled={!credential}
                                className={cn(
                                    "sm:w-auto",
                                    dashboard && "bg-meevent-ink hover:bg-meevent-ink/90"
                                )}
                            >
                                Vincular Google
                            </SubmitButton>
                        </fieldset>
                    </form>
                </AccessSection>
            )}
            <AccountSection
                compact={dashboard}
                title={dashboard ? "Sesiones" : "Controla tus sesiones"}
                description={
                    dashboard
                        ? undefined
                        : "Si usaste un equipo compartido, puedes cerrar el acceso en todos tus dispositivos."
                }
                icon={<ShieldCheck className="size-5" />}
            >
                <div className="space-y-4">
                    <div className="flex flex-wrap gap-3">
                        <Button
                            variant="outline"
                            className={cn("h-11 rounded-full", dashboard && "rounded-md")}
                            disabled={pending}
                            onClick={() =>
                                dashboard
                                    ? setSessionTarget("current")
                                    : startTransition(() => logout(false))
                            }
                        >
                            <LogOut className="size-4" aria-hidden="true" />
                            Cerrar esta sesión
                        </Button>
                        <Button
                            variant="ghost"
                            className={cn(
                                "h-11 rounded-full text-red-700 hover:bg-red-50",
                                dashboard && "rounded-md"
                            )}
                            disabled={pending}
                            onClick={() => setSessionTarget("all")}
                        >
                            Cerrar todas las sesiones
                        </Button>
                    </div>
                    {dashboard &&
                        (
                            [
                                {
                                    target: "current",
                                    label: "Cerrar esta sesión",
                                    description:
                                        "Se cerrará la sesión en este equipo. ¿Quieres continuar?",
                                },
                                {
                                    target: "all",
                                    label: "Cerrar todas las sesiones",
                                    description:
                                        "Se cerrarán todas tus sesiones en todos los equipos, incluido este. ¿Quieres continuar?",
                                },
                            ] as const
                        ).map(({ target, label, description }) => (
                            <ActionConfirmation
                                key={target}
                                open={sessionTarget === target}
                                destructive
                                label={label}
                                description={description}
                                onCancel={() => setSessionTarget(null)}
                                onConfirm={() => {
                                    setSessionTarget(null);
                                    startTransition(() => logout(target === "all"));
                                }}
                            />
                        ))}
                    {!dashboard && sessionTarget === "all" && (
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
                                    onClick={() => setSessionTarget(null)}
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
                    {!dashboard && (
                        <p className="text-xs leading-5 text-neutral-500">
                            Por ahora no es posible eliminar un método de acceso habilitado.
                        </p>
                    )}
                </div>
            </AccountSection>
        </div>
    );
}
