"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, UserRound } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";
import { updateOrganizerProfileAction } from "@/features/organizer/actions/organizer.actions";
import {
    earliestOrganizerBirthDate,
    latestOrganizerBirthDate,
    organizerProfileSchema,
} from "@/features/organizer/schemas/organizer.schemas";
import type {
    OrganizerProfileDto,
    OrganizerReviewDto,
} from "@/features/organizer/schemas/organizer-api.schemas";
import { AccountSection } from "@/shared/components/forms/account-section";
import { FormField } from "@/shared/components/forms/form-field";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { SubmitButton } from "@/shared/components/forms/submit-button";
import { Input } from "@/shared/components/ui/input";
import { Textarea } from "@/shared/components/ui/textarea";
import { DatePicker } from "@/shared/components/ui/date-picker";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";
import type { ActionResult } from "@/shared/types/action-result.types";

export function OrganizerProfileForm({
    profile,
    review,
}: {
    profile: OrganizerProfileDto;
    review: OrganizerReviewDto;
}) {
    const [result, setResult] = useState<ActionResult>();
    const [savingBio, startSavingBio] = useTransition();
    const inFlight = useRef(false);
    const router = useRouter();
    const { canEditIdentity } = review;
    const {
        register,
        control,
        handleSubmit,
        setError,
        getValues,
        reset,
        formState: { errors, isSubmitting, isDirty },
    } = useForm<z.input<typeof organizerProfileSchema>>({
        resolver: zodResolver(organizerProfileSchema),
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
    const saving = isSubmitting || savingBio;
    async function saveProfile(values: Partial<z.input<typeof organizerProfileSchema>>) {
        if (!isDirty || inFlight.current) return;
        inFlight.current = true;
        setResult(undefined);
        try {
            const response = await updateOrganizerProfileAction(values);
            setResult(response);
            if (!response.success) applyActionFieldErrors(response.fieldErrors, setError);
            else {
                reset({ ...getValues(), ...values });
                router.refresh();
            }
        } catch {
            setResult({
                success: false,
                message: "No se pudo guardar el perfil. Intenta nuevamente.",
            });
        } finally {
            inFlight.current = false;
        }
    }

    return (
        <form
            id="datos-del-perfil"
            noValidate
            aria-busy={saving}
            className="@container min-w-0 scroll-mt-24 space-y-5"
            onSubmit={(event) => {
                if (canEditIdentity) {
                    void handleSubmit(saveProfile)(event);
                } else {
                    event.preventDefault();
                    startSavingBio(() => saveProfile({ bio: getValues("bio") }));
                }
            }}
        >
            <fieldset
                disabled={saving}
                className="min-w-0 space-y-4 [&_input:disabled]:bg-neutral-50 [&_input:disabled]:text-neutral-700 [&_input:disabled]:opacity-100 [&_textarea:disabled]:bg-neutral-50 [&_textarea:disabled]:text-neutral-700 [&_textarea:disabled]:opacity-100"
            >
                <AccountSection
                    compact
                    title="Tu organización"
                    description="El nombre público identifica a tu organización en la ficha de tus eventos."
                    icon={<Building2 className="size-5" />}
                >
                    <div className="grid gap-4 @md:grid-cols-2 @md:[&>div:last-child]:col-span-2 [&>div>label]:block">
                        <FormField
                            id="legalName"
                            label="Nombre legal"
                            error={errors.legalName?.message}
                        >
                            <Input
                                id="legalName"
                                disabled={!canEditIdentity}
                                autoComplete="name"
                                maxLength={150}
                                placeholder="Nombre completo o razón social"
                                aria-invalid={!!errors.legalName}
                                aria-describedby={errors.legalName ? "legalName-error" : undefined}
                                {...register("legalName")}
                            />
                        </FormField>
                        <FormField
                            id="displayName"
                            label="Nombre público"
                            error={errors.displayName?.message}
                        >
                            <Input
                                id="displayName"
                                disabled={!canEditIdentity}
                                maxLength={120}
                                placeholder="Nombre de tu organización"
                                aria-invalid={!!errors.displayName}
                                aria-describedby={
                                    errors.displayName ? "displayName-error" : undefined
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
                            <Textarea
                                id="bio"
                                rows={4}
                                maxLength={1000}
                                placeholder="Cuéntanos qué tipo de experiencias organizas"
                                aria-invalid={!!errors.bio}
                                aria-describedby={errors.bio ? "bio-error" : undefined}
                                {...register("bio")}
                            />
                        </FormField>
                    </div>
                </AccountSection>
                <AccountSection
                    compact
                    title="Identidad y contacto"
                    description="Datos que Meevent usa para la revisión del perfil."
                    icon={<UserRound className="size-5" />}
                >
                    <div className="grid gap-4 @md:grid-cols-2 [&>div>label]:block">
                        <FormField id="dni" label="DNI" error={errors.dni?.message}>
                            <Input
                                id="dni"
                                disabled={!canEditIdentity}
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
                            hint="Debes tener entre 18 y 100 años."
                            error={errors.birthDate?.message}
                        >
                            <Controller
                                control={control}
                                name="birthDate"
                                render={({ field }) => (
                                    <DatePicker
                                        id="birthDate"
                                        label="Fecha de nacimiento"
                                        className="h-9 rounded-md border-neutral-200 bg-white px-3 shadow-none disabled:bg-neutral-50 disabled:text-neutral-700 disabled:opacity-100"
                                        birthDate
                                        min={earliestOrganizerBirthDate()}
                                        max={latestOrganizerBirthDate()}
                                        disabled={!canEditIdentity || isSubmitting}
                                        aria-invalid={!!errors.birthDate}
                                        aria-describedby={
                                            errors.birthDate ? "birthDate-error" : "birthDate-hint"
                                        }
                                        ref={field.ref}
                                        value={field.value}
                                        onChange={field.onChange}
                                    />
                                )}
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
                                disabled={!canEditIdentity}
                                type="tel"
                                autoComplete="tel"
                                placeholder="+51912345678"
                                aria-invalid={!!errors.contactPhone}
                                aria-describedby={
                                    errors.contactPhone ? "contactPhone-error" : "contactPhone-hint"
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
                                disabled={!canEditIdentity}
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
                {(
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
                        {isDirty && (
                            <p role="status" className="mr-auto text-xs text-neutral-600">
                                Tienes cambios por guardar.
                            </p>
                        )}
                        <SubmitButton
                            pending={saving}
                            disabled={!isDirty}
                            pendingLabel="Guardando…"
                            className="bg-meevent-ink hover:bg-meevent-ink/90 sm:w-auto"
                        >
                            Guardar cambios
                        </SubmitButton>
                    </div>
                )}
            </fieldset>
        </form>
    );
}
