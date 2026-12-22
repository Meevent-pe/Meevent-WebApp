"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";

import {
    updateEventAction,
    proposeEventChangeAction,
} from "@/features/events/actions/event.actions";
import {
    DEFAULT_EVENT_LOCATION,
    EventFormFields,
} from "@/features/events/components/event-form-fields";
import { uploadEventBanner } from "@/features/events/lib/cloudinary-upload";
import { toPeruDateTimeInput } from "@/features/events/lib/event-date-time";
import { PERU_DEPARTMENTS } from "@/shared/constants/peru-departments";
import {
    eventDraftUpdateSchema,
    eventUpdateSchema,
    type EventFormValues,
} from "@/features/events/schemas/event.schemas";
import type { EventResponseDto } from "@/features/events/types/event-api.types";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { SubmitButton } from "@/shared/components/forms/submit-button";
import { Textarea } from "@/shared/components/ui/textarea";
import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogCancel,
    AlertDialogAction,
} from "@/shared/components/ui/alert-dialog";
import { toEventUpdateRequestDto } from "@/features/events/mappers/event-request.mapper";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";
import type { ActionResult } from "@/shared/types/action-result.types";
import { useEventConfigurationSave } from "@/features/organizer/components/event-configuration-save";

function toEventFormValues(event: EventResponseDto): EventFormValues {
    const hasCoordinates = event.latitude !== null && event.longitude !== null;

    return {
        title: event.title,
        categorySlug: event.categorySlug ?? "",
        description: event.description ?? "",
        bannerUrl: event.bannerUrl ?? "",
        squareImageUrl: event.squareImageUrl ?? "",
        adultsOnly: event.adultsOnly ?? false,
        startsAt: toPeruDateTimeInput(event.startsAt),
        endsAt: toPeruDateTimeInput(event.endsAt),
        venueName: event.venueName ?? "",
        address: event.address ?? "",
        cityId: event.cityId ?? DEFAULT_EVENT_LOCATION.cityId,
        latitude: event.latitude ?? DEFAULT_EVENT_LOCATION.latitude,
        longitude: event.longitude ?? DEFAULT_EVENT_LOCATION.longitude,
        locationConfirmed: hasCoordinates,
        salesOpenAt: event.salesOpenAt ? toPeruDateTimeInput(event.salesOpenAt) : "",
        salesCloseAt: event.salesCloseAt ? toPeruDateTimeInput(event.salesCloseAt) : "",
    };
}

export function EventEditForm({
    categories,
    event,
    proposal = false,
    formId,
}: {
    categories: { slug: string; name: string }[];
    event: EventResponseDto;
    proposal?: boolean;
    formId?: string;
}) {
    const router = useRouter();
    const [result, setResult] = useState<ActionResult | null>(null);
    const [bannerFile, setBannerFile] = useState<File | null>(null);
    const [squareImageFile, setSquareImageFile] = useState<File | null>(null);
    const [uploadingBanner, setUploadingBanner] = useState(false);
    const [reason, setReason] = useState("");
    const [reviewValues, setReviewValues] = useState<EventFormValues | null>(null);
    const inFlight = useRef(false);
    const formElement = useRef<HTMLFormElement>(null);
    const configuration = useEventConfigurationSave();
    const reportSaveState = configuration?.setDetails;
    const form = useForm<EventFormValues>({
        resolver: zodResolver(proposal ? eventUpdateSchema : eventDraftUpdateSchema),
        defaultValues: toEventFormValues(event),
    });
    const {
        handleSubmit,
        setValue,
        setError,
        clearErrors,
        reset,
        formState: { isSubmitting, isDirty },
    } = form;

    function handleBannerChange(file: File | null) {
        setBannerFile(file);
        setValue("bannerUrl", event.bannerUrl ?? "", { shouldValidate: false });
        clearErrors("bannerUrl");
    }

    function handleBannerError(message: string | null) {
        if (message) setError("bannerUrl", { type: "validate", message });
        else clearErrors("bannerUrl");
    }

    async function saveEvent(values: EventFormValues) {
        if (inFlight.current || (!isDirty && !bannerFile && !squareImageFile)) return;
        inFlight.current = true;
        setResult(null);
        let bannerUrl = values.bannerUrl;
        let squareImageUrl = values.squareImageUrl;

        try {
            if (bannerFile && bannerUrl === (event.bannerUrl ?? "")) {
                setUploadingBanner(true);
                try {
                    const uploadedBanner = await uploadEventBanner(bannerFile);
                    bannerUrl = uploadedBanner.secureUrl;
                    setValue("bannerUrl", bannerUrl, { shouldValidate: false });
                } catch (error) {
                    const message =
                        error instanceof Error
                            ? error.message
                            : "No se pudo subir el banner del evento.";
                    setError("bannerUrl", { type: "server", message });
                    setResult({ success: false, message });
                    if (formId) toast.error(message);
                    return;
                } finally {
                    setUploadingBanner(false);
                }
            }

            if (squareImageFile && !squareImageUrl) {
                setUploadingBanner(true);
                try {
                    squareImageUrl = (await uploadEventBanner(squareImageFile, "square")).secureUrl;
                    setValue("squareImageUrl", squareImageUrl, { shouldDirty: true });
                } catch (error) {
                    const message =
                        error instanceof Error
                            ? error.message
                            : "No se pudo subir la imagen cuadrada.";
                    setError("squareImageUrl", { type: "server", message });
                    setResult({ success: false, message });
                    if (formId) toast.error(message);
                    return;
                } finally {
                    setUploadingBanner(false);
                }
            }

            const actionResult = proposal
                ? await proposeEventChangeAction(event.id, event.contentVersion, reason, {
                      ...values,
                      bannerUrl,
                      squareImageUrl,
                  })
                : await updateEventAction(event.id, { ...values, bannerUrl, squareImageUrl });
            if (!actionResult.success) {
                setResult(actionResult);
                applyActionFieldErrors(actionResult.fieldErrors, setError);
                if (formId) toast.error(actionResult.message);
                return;
            }

            setBannerFile(null);
            setSquareImageFile(null);
            reset({ ...values, bannerUrl, squareImageUrl });
            if (formId && configuration?.visibility) await configuration.saveVisibility(true);
            else toast.success(actionResult.message);
            router.refresh();
        } finally {
            inFlight.current = false;
        }
    }
    function prepareProposal(values: EventFormValues) {
        if (!reason.trim()) {
            toast.error("Indica el motivo de la propuesta.");
            return;
        }
        setReviewValues(values);
    }
    const reviewPayload = reviewValues ? toEventUpdateRequestDto(reviewValues, event) : {};
    const fieldLabels = {
        title: "Título",
        description: "Descripción",
        categorySlug: "Categoría",
        bannerUrl: "Portada panorámica",
        squareImageUrl: "Imagen cuadrada",
        removeSquareImage: "Imagen cuadrada",
        startsAt: "Inicio",
        endsAt: "Fin",
        venueName: "Recinto",
        address: "Dirección",
        cityId: "Departamento",
        location: "Ubicación",
        salesOpenAt: "Apertura de ventas",
        salesCloseAt: "Cierre de ventas",
        adultsOnly: "Público del evento",
    } as const;
    const reviewEntries = Object.entries(reviewPayload).filter(
        ([key]) =>
            key !== "latitude" &&
            key !== "longitude" &&
            key !== "timezone" &&
            !["venueName", "address", "cityId"].includes(key) &&
            !(squareImageFile && key === "removeSquareImage")
    );
    if (
        reviewValues &&
        ["latitude", "longitude", "venueName", "address", "cityId"].some((key) =>
            Object.hasOwn(reviewPayload, key)
        )
    ) {
        reviewEntries.push([
            "location",
            [
                reviewValues.venueName,
                reviewValues.address,
                PERU_DEPARTMENTS.find((department) => department.id === Number(reviewValues.cityId))
                    ?.name,
            ]
                .filter(Boolean)
                .join("\n"),
        ]);
    }
    if (bannerFile && !reviewPayload.bannerUrl)
        reviewEntries.push(["bannerUrl", "Nueva portada seleccionada"]);
    if (squareImageFile && !reviewPayload.squareImageUrl)
        reviewEntries.push(["squareImageUrl", "Nueva imagen seleccionada"]);
    const pending = isSubmitting || uploadingBanner;
    const dirty = isDirty || Boolean(bannerFile || squareImageFile);
    useEffect(() => {
        if (formId) reportSaveState?.({ dirty, pending });
    }, [dirty, formId, pending, reportSaveState]);

    function revealValidationErrors() {
        if (!formId) return;
        const trigger = formElement.current
            ?.closest("[data-slot=accordion-item]")
            ?.querySelector<HTMLButtonElement>("[data-slot=accordion-trigger]");
        if (trigger?.getAttribute("aria-expanded") === "false") trigger.click();
        trigger?.scrollIntoView({ block: "nearest" });
        toast.error("Revisa los campos marcados en Datos del evento.");
    }

    return (
        <form
            id={formId}
            ref={formElement}
            onSubmit={(event) =>
                void handleSubmit(
                    proposal ? prepareProposal : saveEvent,
                    revealValidationErrors
                )(event)
            }
            className="mx-auto max-w-6xl space-y-6"
            noValidate
        >
            {!proposal && (
                <p className="text-xs leading-5 text-neutral-600">
                    Puedes guardar el borrador por etapas. Si dejas un campo vacío, se conserva el
                    dato guardado.
                </p>
            )}
            <EventFormFields
                categories={categories}
                form={form}
                bannerFile={bannerFile}
                squareImageFile={squareImageFile}
                onSquareImageChange={(file) => {
                    setSquareImageFile(file);
                    setValue("squareImageUrl", file ? "" : (event.squareImageUrl ?? ""), {
                        shouldDirty: true,
                    });
                    clearErrors("squareImageUrl");
                }}
                onSquareImageError={(message) => {
                    if (message) setError("squareImageUrl", { type: "validate", message });
                    else clearErrors("squareImageUrl");
                }}
                onRemoveSquareImage={() => {
                    setValue("squareImageUrl", "", { shouldDirty: true });
                    clearErrors("squareImageUrl");
                }}
                currentBannerUrl={event.bannerUrl}
                disabled={pending || Boolean(formId && configuration?.savingVisibility)}
                ageRestrictionLocked={Boolean(event.firstPublishedAt)}
                onBannerChange={handleBannerChange}
                onBannerError={handleBannerError}
            />

            {proposal ? (
                <section className="space-y-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                    <label htmlFor="proposal-reason" className="text-sm font-semibold">
                        Motivo de la propuesta
                    </label>
                    <Textarea
                        id="proposal-reason"
                        required
                        maxLength={2000}
                        value={reason}
                        placeholder="Cuéntanos por qué necesitas actualizar el evento."
                        onChange={(e) => setReason(e.target.value)}
                        className="max-h-48 min-h-24 bg-white"
                    />
                    <div className="flex justify-between gap-3 text-xs text-neutral-600">
                        <p>
                            Los cambios esenciales requieren al menos 72 horas de anticipación.
                            Podrían pausar las ventas y habilitar devoluciones cuando se envíen a
                            revisión.
                        </p>
                        <span className="shrink-0 tabular-nums">{reason.length}/2000</span>
                    </div>
                </section>
            ) : null}

            {result ? (
                <FormAlert type="error" message={result.message} traceId={result.traceId} />
            ) : null}

            {!formId && (
                <div className="flex flex-col gap-2 border-t border-neutral-200 pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
                    {!proposal && !pending && !dirty && !result && (
                        <p className="text-xs text-neutral-600">No hay cambios por guardar.</p>
                    )}
                    <SubmitButton
                        pending={pending}
                        disabled={!dirty || (proposal && !reason.trim())}
                        pendingLabel={
                            uploadingBanner ? "Subiendo banner..." : "Guardando cambios..."
                        }
                        className="bg-meevent-ink hover:bg-meevent-ink/90 sm:w-auto"
                    >
                        {proposal ? "Guardar propuesta privada" : "Guardar cambios"}
                    </SubmitButton>
                </div>
            )}
            {proposal && (
                <AlertDialog
                    open={reviewValues !== null}
                    onOpenChange={(open) => {
                        if (!open) setReviewValues(null);
                    }}
                >
                    <AlertDialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
                        <AlertDialogHeader>
                            <AlertDialogTitle>Revisa los cambios de tu propuesta</AlertDialogTitle>
                            <AlertDialogDescription>
                                Se guardará como borrador privado. El evento publicado conserva sus
                                datos hasta que se aprueben los cambios.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <dl className="divide-y rounded-md border px-3 text-sm">
                            {reviewEntries.map(([key, value]) => (
                                <div key={key} className="py-3">
                                    <dt className="font-semibold">
                                        {fieldLabels[key as keyof typeof fieldLabels] ?? key}
                                    </dt>
                                    <dd className="mt-1 max-h-28 overflow-y-auto break-words whitespace-pre-wrap text-neutral-600">
                                        {key === "categorySlug"
                                            ? (categories.find(
                                                  (category) => category.slug === value
                                              )?.name ?? String(value))
                                            : key === "removeSquareImage"
                                              ? "Se quitará la imagen cuadrada"
                                              : key === "bannerUrl" || key === "squareImageUrl"
                                                ? "Se reemplazará la imagen"
                                                : /At$/.test(key)
                                                  ? toPeruDateTimeInput(String(value)).replace(
                                                        "T",
                                                        " "
                                                    )
                                                  : String(value)}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Volver a editar</AlertDialogCancel>
                            <AlertDialogAction
                                onClick={() => {
                                    setReviewValues(null);
                                    void handleSubmit(saveEvent, revealValidationErrors)();
                                }}
                            >
                                Guardar propuesta
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </form>
    );
}
