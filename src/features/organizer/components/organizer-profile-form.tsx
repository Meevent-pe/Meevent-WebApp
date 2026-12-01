"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { BadgeCheck, Building2, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { updateOrganizerProfileAction } from "@/features/organizer/actions/organizer.actions";
import { organizerProfileSchema } from "@/features/organizer/schemas/organizer.schemas";
import type {
    OrganizerProfileDto,
    OrganizerReviewDto,
} from "@/features/organizer/schemas/organizer-api.schemas";
import { AccountSection } from "@/shared/components/forms/account-section";
import { FormField } from "@/shared/components/forms/form-field";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { SubmitButton } from "@/shared/components/forms/submit-button";
import { Input } from "@/shared/components/ui/input";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";
import type { ActionResult } from "@/shared/types/action-result.types";

const FIELD_LABELS: Record<string, string> = {
    legalName: "Nombre legal",
    displayName: "Nombre público",
    dni: "DNI",
    birthDate: "Fecha de nacimiento",
    contactPhone: "Teléfono",
    organizerLegalVersion: "Condiciones de organizador",
};
export function OrganizerProfileForm({
    profile,
    review,
}: {
    profile: OrganizerProfileDto;
    review: OrganizerReviewDto;
}) {
    const [result, setResult] = useState<ActionResult>();
    const router = useRouter();
    const { canEditIdentity } = review;
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<z.input<typeof organizerProfileSchema>>({
        resolver: (values, context, options) =>
            canEditIdentity
                ? zodResolver(organizerProfileSchema)(values, context, options)
                : { values, errors: {} },
        defaultValues: {
            legalName: review.proposedIdentity.legalName ?? "",
            displayName: review.proposedIdentity.displayName ?? "",
            dni: review.proposedIdentity.dni ?? "",
            birthDate: review.proposedIdentity.birthDate ?? "",
            contactPhone: review.proposedIdentity.contactPhone ?? "",
            ruc: review.proposedIdentity.ruc ?? "",
            bio: profile.bio ?? "",
        },
    });
    return (
        <div className="meevent-account-ui grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <form
                noValidate
                className="min-w-0 space-y-6"
                onSubmit={handleSubmit(async (values) => {
                    setResult(undefined);
                    try {
                        const response = await updateOrganizerProfileAction(
                            canEditIdentity ? values : { bio: values.bio }
                        );
                        setResult(response);
                        if (!response.success)
                            applyActionFieldErrors(response.fieldErrors, setError);
                        else router.refresh();
                    } catch {
                        setResult({
                            success: false,
                            message: "No se pudo guardar el perfil. Intenta nuevamente.",
                        });
                    }
                })}
            >
                <fieldset
                    disabled={isSubmitting || review.status === "PENDING"}
                    className="space-y-6 [&_input:read-only]:cursor-default [&_input:read-only]:bg-neutral-50"
                >
                    <AccountSection
                        title="Tu organización"
                        description="Define la identidad de tu organización en Meevent."
                        icon={<Building2 className="size-5" />}
                    >
                        <div className="space-y-5">
                            <FormField
                                id="legalName"
                                label="Nombre legal"
                                error={errors.legalName?.message}
                            >
                                <Input
                                    id="legalName"
                                    readOnly={!canEditIdentity}
                                    autoComplete="name"
                                    maxLength={150}
                                    placeholder="Nombre completo o razón social"
                                    aria-invalid={!!errors.legalName}
                                    aria-describedby={
                                        errors.legalName ? "legalName-error" : undefined
                                    }
                                    {...register("legalName")}
                                />
                            </FormField>
                            <FormField
                                id="displayName"
                                label="Nombre público"
                                hint="Visible para el público en Meevent cuando se apruebe tu perfil."
                                error={errors.displayName?.message}
                            >
                                <Input
                                    id="displayName"
                                    readOnly={!canEditIdentity}
                                    maxLength={120}
                                    placeholder="Nombre de tu organización"
                                    aria-invalid={!!errors.displayName}
                                    aria-describedby={
                                        errors.displayName
                                            ? "displayName-error"
                                            : "displayName-hint"
                                    }
                                    {...register("displayName")}
                                />
                            </FormField>
                            <FormField
                                id="bio"
                                label="Sobre tu organización"
                                optional
                                error={errors.bio?.message}
                            >
                                <textarea
                                    id="bio"
                                    rows={4}
                                    placeholder="Cuéntanos qué tipo de experiencias organizas"
                                    aria-invalid={!!errors.bio}
                                    aria-describedby={errors.bio ? "bio-error" : undefined}
                                    {...register("bio")}
                                />
                            </FormField>
                        </div>
                    </AccountSection>
                    <AccountSection
                        title="Identidad y contacto"
                        description="Estos datos son necesarios antes de crear tu primer evento."
                        icon={<UserRound className="size-5" />}
                    >
                        <div className="grid gap-5 sm:grid-cols-2">
                            <FormField id="dni" label="DNI" error={errors.dni?.message}>
                                <Input
                                    id="dni"
                                    readOnly={!canEditIdentity}
                                    inputMode="numeric"
                                    maxLength={8}
                                    placeholder="8 dígitos"
                                    aria-invalid={!!errors.dni}
                                    aria-describedby={errors.dni ? "dni-error" : undefined}
                                    {...register("dni")}
                                />
                            </FormField>
                            <FormField
                                id="birthDate"
                                label="Fecha de nacimiento"
                                hint="Debes tener 18 años o más."
                                error={errors.birthDate?.message}
                            >
                                <Input
                                    id="birthDate"
                                    readOnly={!canEditIdentity}
                                    type="date"
                                    autoComplete="bday"
                                    aria-invalid={!!errors.birthDate}
                                    aria-describedby={
                                        errors.birthDate ? "birthDate-error" : "birthDate-hint"
                                    }
                                    {...register("birthDate")}
                                />
                            </FormField>
                            <FormField
                                id="contactPhone"
                                label="Teléfono"
                                hint="Incluye el código de país, por ejemplo +51."
                                error={errors.contactPhone?.message}
                            >
                                <Input
                                    id="contactPhone"
                                    readOnly={!canEditIdentity}
                                    type="tel"
                                    autoComplete="tel"
                                    placeholder="+51912345678"
                                    aria-invalid={!!errors.contactPhone}
                                    aria-describedby={
                                        errors.contactPhone
                                            ? "contactPhone-error"
                                            : "contactPhone-hint"
                                    }
                                    {...register("contactPhone")}
                                />
                            </FormField>
                            <FormField
                                id="ruc"
                                label="RUC"
                                optional
                                hint={
                                    profile.ruc
                                        ? "Si lo dejas vacío se conservará el RUC actual."
                                        : "11 dígitos, si corresponde a tu organización."
                                }
                                error={errors.ruc?.message}
                            >
                                <Input
                                    id="ruc"
                                    readOnly={!canEditIdentity}
                                    inputMode="numeric"
                                    maxLength={11}
                                    placeholder="11 dígitos"
                                    aria-invalid={!!errors.ruc}
                                    aria-describedby={errors.ruc ? "ruc-error" : "ruc-hint"}
                                    {...register("ruc")}
                                />
                            </FormField>
                        </div>
                    </AccountSection>
                    {result && (
                        <FormAlert
                            type={result.success ? "success" : "error"}
                            message={result.message}
                            traceId={result.traceId}
                        />
                    )}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-neutral-500">
                            Tus cambios se guardan al confirmar.
                        </p>
                        <SubmitButton
                            appearance="auth"
                            pending={isSubmitting}
                            pendingLabel="Guardando…"
                            className="sm:w-auto"
                        >
                            Guardar cambios
                        </SubmitButton>
                    </div>
                </fieldset>
            </form>
            <aside className="rounded-2xl border border-neutral-200 bg-white p-6 lg:sticky lg:top-24">
                <span className="bg-meevent-primary/10 text-meevent-primary mb-4 flex size-11 items-center justify-center rounded-xl">
                    <BadgeCheck className="size-6" aria-hidden="true" />
                </span>
                <h2 className="font-semibold">
                    {review.status === "APPROVED" ? "Identidad aprobada" : "Prepara tu identidad"}
                </h2>
                <p className="mt-2 text-sm leading-6 text-neutral-500">
                    {profile.profileComplete
                        ? "La publicación requiere identidad aprobada y revisión independiente del evento."
                        : "Puedes crear borradores sin completar el perfil. Para solicitar publicación, prepara y envía tu identidad a revisión."}
                </p>
                {!profile.profileComplete && (
                    <ul className="mt-4 space-y-2 text-sm text-neutral-700">
                        {profile.missingFields.map((field) => (
                            <li key={field} className="flex items-center gap-2">
                                <span className="bg-meevent-primary size-1.5 rounded-full" />
                                {FIELD_LABELS[field] ?? field}
                            </li>
                        ))}
                    </ul>
                )}
                {profile.profileComplete && (
                    <Link
                        href="/organizador/eventos/nuevo"
                        className="text-meevent-primary mt-4 inline-block text-sm font-semibold hover:underline"
                    >
                        Crear mi evento →
                    </Link>
                )}
                <p className="mt-6 border-t border-neutral-100 pt-4 text-xs leading-5 text-neutral-500">
                    Completar estos datos no equivale a una verificación externa de identidad o de
                    titularidad del DNI, RUC o teléfono.
                </p>
            </aside>
        </div>
    );
}
