"use client";

import { useId } from "react";
import { Check, Globe, Link2, Mail, MailPlus, Trash2 } from "lucide-react";
import { Mutation } from "@/features/admissions/components/mutation";
import { Input } from "@/shared/components/ui/input";
import { TooltipProvider } from "@/shared/components/ui/tooltip";
import { useEventConfigurationSave } from "@/features/organizer/components/event-configuration-save";
import { cn } from "@/shared/lib/utils";
import { inviteToEvent, revokeEventInvitation } from "./discovery.actions";
import { visibilityLabels, type EventVisibility } from "./contracts";

const options = [
    {
        value: "PUBLIC",
        description: "Aparece en el catálogo de Meevent tras la aprobación.",
        icon: Globe,
    },
    {
        value: "UNLISTED",
        description: "Cualquiera con el enlace puede abrir el evento.",
        icon: Link2,
    },
    {
        value: "INVITE_ONLY",
        description: "Solo los invitados con cuenta verificada pueden reservar.",
        icon: Mail,
    },
] as const;

export function VisibilityForm({
    current,
    allowed,
    awaitingPublication,
}: {
    current: EventVisibility;
    allowed: EventVisibility[];
    awaitingPublication: boolean;
}) {
    const id = useId();
    const configuration = useEventConfigurationSave();
    const saved = configuration?.savedVisibility ?? current;
    const draft = configuration?.visibility;
    const selection = draft && allowed.includes(draft) ? draft : saved;
    const pending = configuration?.savingVisibility || configuration?.details.pending;
    const showInvitationHint = awaitingPublication && selection === "INVITE_ONLY";
    const invitationHintId = `${id}-invitation-hint`;

    return (
        <fieldset className="@container min-w-0" aria-busy={pending} disabled={pending}>
            <legend className="sr-only">Quién puede acceder al evento</legend>
            <div className="grid gap-2.5 @2xl:grid-cols-3">
                {options.map(({ value, description, icon: Icon }) => {
                    const label = visibilityLabels[value];
                    const disabled =
                        !configuration || !allowed.length || (value !== saved && !allowed.includes(value));
                    const selected = selection === value;
                    const labelId = `${id}-${value}-label`;
                    const descriptionId = `${id}-${value}-description`;
                    return (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={selected}
                            className="focus-visible:outline-meevent-ink/50 relative min-w-0 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2"
                            disabled={disabled}
                            aria-labelledby={labelId}
                            aria-describedby={
                                showInvitationHint && value === "INVITE_ONLY"
                                    ? `${descriptionId} ${invitationHintId}`
                                    : descriptionId
                            }
                            onClick={() =>
                                configuration?.setVisibility(value === saved ? null : value)
                            }
                        >
                            <span
                                className={cn(
                                    "flex h-full items-start gap-3 rounded-lg border border-neutral-200 bg-white px-3 py-3.5 motion-safe:transition-colors @2xl:px-4",
                                    disabled
                                        ? "bg-neutral-50 text-neutral-600"
                                        : "cursor-pointer hover:bg-neutral-50",
                                    selected && "border-rose-200 bg-rose-50/70 hover:bg-rose-50"
                                )}
                            >
                                <span
                                    className={cn(
                                        "grid size-8 shrink-0 place-items-center rounded-md bg-neutral-100 text-neutral-600",
                                        selected && "text-meevent-ink bg-rose-100"
                                    )}
                                    aria-hidden="true"
                                >
                                    <Icon className="size-4" />
                                </span>
                                <span className="min-w-0 flex-1 space-y-1 pt-0.5">
                                    <span
                                        id={labelId}
                                        className={cn(
                                            "block text-sm font-semibold",
                                            selected && "text-meevent-ink"
                                        )}
                                    >
                                        {label}
                                    </span>
                                    <span
                                        id={descriptionId}
                                        className="block text-xs leading-[1.45] text-neutral-600"
                                    >
                                        {description}
                                    </span>
                                    {disabled && !selected && (
                                        <span className="block text-xs text-neutral-500">
                                            No disponible
                                        </span>
                                    )}
                                </span>
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        "mt-1 grid size-4 shrink-0 place-items-center rounded-full border border-neutral-300 bg-white",
                                        selected && "border-meevent-ink bg-meevent-ink text-white"
                                    )}
                                >
                                    {selected && <Check className="size-2.5" strokeWidth={2.5} />}
                                </span>
                            </span>
                        </button>
                    );
                })}
                {showInvitationHint && (
                    <p
                        id={invitationHintId}
                        className="flex items-start gap-2 px-3 text-sm text-neutral-600 @2xl:col-start-3 @2xl:px-4"
                    >
                        <Mail
                            className="text-meevent-ink mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Podrás enviar invitaciones cuando se publique el evento.
                    </p>
                )}
            </div>
        </fieldset>
    );
}

export function InviteForm({ eventId }: { eventId: number }) {
    return (
        <Mutation
            label="Enviar invitación"
            feedback="toast"
            intent="primary"
            success="Solicitud de envío registrada. Consulta el estado en la lista."
            submit={(data) => inviteToEvent(eventId, data.get("email"))}
        >
            <label className="block max-w-md text-sm font-medium">
                Correo de la persona invitada
                <Input
                    name="email"
                    type="email"
                    autoComplete="off"
                    placeholder="invitado@ejemplo.com"
                    required
                    maxLength={150}
                />
            </label>
        </Mutation>
    );
}

export function InvitationActions({
    eventId,
    invitationId,
    email,
    canResend,
}: {
    eventId: number;
    invitationId: number;
    email: string;
    canResend: boolean;
}) {
    return (
        <TooltipProvider delayDuration={150}>
            <div className="inline-flex items-center gap-1">
                {canResend && (
                    <Mutation
                        label="Reenviar correo"
                        submitIcon={<MailPlus aria-hidden="true" />}
                        submitAriaLabel={`Reenviar correo a ${email}`}
                        cooldownOnSuccess={60}
                        feedback="toast"
                        success="Solicitud de reenvío registrada."
                        submit={() => inviteToEvent(eventId, email)}
                    />
                )}
                <Mutation
                    label="Revocar acceso"
                    submitIcon={<Trash2 aria-hidden="true" />}
                    submitAriaLabel={`Revocar acceso de ${email}`}
                    feedback="toast"
                    intent="danger"
                    success="Acceso revocado."
                    confirm={`Se quitará el acceso de ${email} a la ficha y a nuevas reservas.`}
                    submit={() => revokeEventInvitation(eventId, invitationId)}
                />
            </div>
        </TooltipProvider>
    );
}
