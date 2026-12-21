"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CalendarDays, FileText, MapPin, Ticket } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";

import { createEventAction } from "@/features/events/actions/event.actions";
import {
    DEFAULT_EVENT_LOCATION,
    EventFormFields,
} from "@/features/events/components/event-form-fields";
import { uploadEventBanner } from "@/features/events/lib/cloudinary-upload";
import {
    eventDraftCreateSchema,
    eventFormSchema,
    type EventFormValues,
} from "@/features/events/schemas/event.schemas";
import accordionStyles from "@/features/organizer/components/event-configuration-accordion.module.css";
import { ConfigurationSection } from "@/features/organizer/components/event-configuration-section";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { Accordion } from "@/shared/components/ui/accordion";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";
import { applyActionFieldErrors } from "@/shared/lib/apply-action-field-errors";
import { mapZodValidationError } from "@/shared/lib/map-zod-validation-error";
import { cn } from "@/shared/lib/utils";
import type { ActionResult } from "@/shared/types/action-result.types";

const sections = [
    {
        id: "details",
        title: "Datos del evento",
        description: "Título, descripción y portada",
        icon: FileText,
        fields: [
            "title",
            "description",
            "adultsOnly",
            "bannerUrl",
            "squareImageUrl",
            "categorySlug",
        ],
    },
    {
        id: "schedule",
        title: "Fecha y ventas",
        description: "Hora del evento y periodo de venta",
        icon: CalendarDays,
        fields: ["startsAt", "endsAt", "salesOpenAt", "salesCloseAt"],
    },
    {
        id: "location",
        title: "Ubicación",
        description: "Recinto y dirección",
        icon: MapPin,
        fields: ["venueName", "address", "cityId", "latitude", "longitude", "locationConfirmed"],
    },
] as const satisfies readonly {
    id: string;
    title: string;
    description: string;
    icon: typeof FileText;
    fields: readonly FieldPath<EventFormValues>[];
}[];

type Intention = "draft" | "continue";

export function EventCreateForm({ categories }: { categories: { slug: string; name: string }[] }) {
    const router = useRouter();
    const formElement = useRef<HTMLFormElement>(null);
    const inFlight = useRef(false);
    const [result, setResult] = useState<ActionResult | null>(null);
    const [bannerFile, setBannerFile] = useState<File | null>(null);
    const [squareImageFile, setSquareImageFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [intention, setIntention] = useState<Intention | null>(null);
    const [section, setSection] = useState("details");
    const form = useForm<EventFormValues>({
        resolver: zodResolver(eventDraftCreateSchema),
        shouldFocusError: false,
        defaultValues: {
            title: "",
            description: "",
            categorySlug: "",
            bannerUrl: "",
            squareImageUrl: "",
            adultsOnly: false,
            startsAt: "",
            endsAt: "",
            ...DEFAULT_EVENT_LOCATION,
            salesOpenAt: "",
            salesCloseAt: "",
        },
    });
    const {
        handleSubmit,
        setValue,
        setError,
        clearErrors,
        formState: { errors },
    } = form;

    function revealErrors(fields: object) {
        const invalid = sections.find(({ fields: entries }) =>
            entries.some((field) => Object.hasOwn(fields, field))
        );
        if (!invalid) return;
        setSection(invalid.id);
        window.requestAnimationFrame(() => {
            const trigger = formElement.current?.querySelector<HTMLButtonElement>(
                "#" + invalid.id + " [data-slot=accordion-trigger]"
            );
            trigger?.focus();
            trigger?.scrollIntoView({ block: "nearest" });
        });
    }

    function handleBannerChange(file: File | null) {
        setBannerFile(file);
        setValue("bannerUrl", "");
        clearErrors("bannerUrl");
    }

    function reportFailure(failure: ActionResult) {
        setResult(failure);
        applyActionFieldErrors(failure.fieldErrors, setError);
        if (failure.fieldErrors) revealErrors(failure.fieldErrors);
    }

    function submit(mode: Intention) {
        if (inFlight.current) return;
        inFlight.current = true;
        setIntention(mode);
        setResult(null);
        let navigating = false;

        void handleSubmit(async (values) => {
            if (mode === "continue") {
                const complete = eventFormSchema.safeParse(values);
                const validation = complete.success ? null : mapZodValidationError(complete.error);
                const fieldErrors = { ...validation?.fieldErrors };
                if (!values.bannerUrl && !bannerFile) {
                    fieldErrors.bannerUrl = "Selecciona una portada para el evento";
                }
                if (!values.categorySlug)
                    fieldErrors.categorySlug = "Selecciona una categoría para continuar.";
                if (Object.keys(fieldErrors).length) {
                    reportFailure({
                        success: false,
                        message: "Completa los datos señalados para continuar.",
                        fieldErrors,
                    });
                    return;
                }
            }

            let bannerUrl = values.bannerUrl;
            if (!bannerUrl && bannerFile) {
                setUploading(true);
                try {
                    const uploaded = await uploadEventBanner(bannerFile);
                    bannerUrl = uploaded.secureUrl;
                    setValue("bannerUrl", bannerUrl);
                } catch (error) {
                    const message =
                        error instanceof Error ? error.message : "No se pudo subir la portada.";
                    reportFailure({ success: false, message, fieldErrors: { bannerUrl: message } });
                    return;
                } finally {
                    setUploading(false);
                }
            }

            let squareImageUrl = values.squareImageUrl;
            if (!squareImageUrl && squareImageFile) {
                setUploading(true);
                try {
                    squareImageUrl = (await uploadEventBanner(squareImageFile, "square")).secureUrl;
                    setValue("squareImageUrl", squareImageUrl);
                } catch (error) {
                    const message =
                        error instanceof Error
                            ? error.message
                            : "No se pudo subir la imagen cuadrada.";
                    reportFailure({
                        success: false,
                        message,
                        fieldErrors: { squareImageUrl: message },
                    });
                    return;
                } finally {
                    setUploading(false);
                }
            }

            const response = await createEventAction(
                { ...values, bannerUrl, squareImageUrl },
                mode
            );
            if (!response.success || !response.redirectTo) {
                reportFailure(response);
                return;
            }
            navigating = true;
            router.replace(response.redirectTo);
        }, revealErrors)()
            .catch(() =>
                setResult({
                    success: false,
                    message: "No se pudo guardar el evento. Vuelve a intentarlo.",
                })
            )
            .finally(() => {
                if (navigating) return;
                inFlight.current = false;
                setIntention(null);
            });
    }

    function actionLabel(mode: Intention, label: string) {
        return intention === mode ? (
            <>
                <Spinner aria-hidden="true" />
                {uploading ? "Subiendo portada…" : "Guardando…"}
            </>
        ) : (
            label
        );
    }

    const pending = intention !== null;
    return (
        <form
            ref={formElement}
            onSubmit={(event) => {
                event.preventDefault();
                submit("draft");
            }}
            className="pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]"
            noValidate
            aria-busy={pending}
        >
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_17rem] xl:items-start">
                <div className="min-w-0 space-y-4">
                    <div className="rounded-xl border border-neutral-200 bg-white px-3 shadow-xs sm:px-5">
                        <EventFormFields
                            categories={categories}
                            form={form}
                            bannerFile={bannerFile}
                            squareImageFile={squareImageFile}
                            onSquareImageChange={(file) => {
                                setSquareImageFile(file);
                                setValue("squareImageUrl", "");
                                clearErrors("squareImageUrl");
                            }}
                            onSquareImageError={(message) => {
                                if (message)
                                    setError("squareImageUrl", { type: "validate", message });
                                else clearErrors("squareImageUrl");
                            }}
                            disabled={pending}
                            requireFutureStart
                            onBannerChange={handleBannerChange}
                            onBannerError={(message) => {
                                if (message) setError("bannerUrl", { type: "validate", message });
                                else clearErrors("bannerUrl");
                            }}
                            renderSections={(panels) => (
                                <Accordion
                                    aria-label="Datos para crear el evento"
                                    type="single"
                                    collapsible
                                    value={section}
                                    onValueChange={setSection}
                                    className={accordionStyles.root}
                                >
                                    {sections.map(
                                        ({ id, title, description, icon: Icon, fields }) => (
                                            <ConfigurationSection
                                                key={id}
                                                id={id}
                                                title={title}
                                                description={description}
                                                summary={
                                                    fields.some((field) => errors[field])
                                                        ? "Por revisar"
                                                        : undefined
                                                }
                                                icon={<Icon className="size-5" />}
                                            >
                                                {panels[id]}
                                            </ConfigurationSection>
                                        )
                                    )}
                                </Accordion>
                            )}
                        />
                    </div>
                    {result && (
                        <FormAlert type="error" message={result.message} traceId={result.traceId} />
                    )}
                </div>
                <aside className="sticky top-24 hidden rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-600 shadow-xs xl:block">
                    <div className="mb-3 flex items-center gap-2 text-[#291820]">
                        <Ticket className="text-meevent-ink size-4" aria-hidden="true" />
                        <h2 className="font-semibold">Después de guardar</h2>
                    </div>
                    <p className="leading-relaxed">
                        Configura los tipos de entrada, precios y cupos en el editor antes de
                        solicitar la publicación.
                    </p>
                </aside>
            </div>
            <footer aria-label="Acciones de creación" className={accordionStyles.publicationBar}>
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6 lg:px-8">
                    <p className="hidden text-xs text-neutral-600 lg:block">
                        Solo necesitas el título para guardar un borrador.
                    </p>
                    <div className="ml-auto flex flex-wrap justify-end gap-1.5 sm:gap-2">
                        <Link
                            href="/organizador/eventos"
                            aria-disabled={pending || undefined}
                            onClick={(event) => {
                                if (pending) event.preventDefault();
                            }}
                            className={cn(
                                buttonVariants({ variant: "ghost" }),
                                "px-2 max-sm:text-xs sm:px-3",
                                pending && "pointer-events-none opacity-50"
                            )}
                        >
                            Cancelar
                        </Link>
                        <Button
                            type="submit"
                            variant="outline"
                            disabled={pending}
                            className="px-2.5 max-sm:text-xs sm:px-4"
                        >
                            {actionLabel("draft", "Guardar borrador")}
                        </Button>
                        <Button
                            type="button"
                            disabled={pending}
                            onClick={() => submit("continue")}
                            className="bg-meevent-ink hover:bg-meevent-ink/90 px-2.5 max-sm:text-xs sm:px-4"
                        >
                            {actionLabel("continue", "Continuar")}
                            {!pending && <ArrowRight className="size-4" aria-hidden="true" />}
                        </Button>
                    </div>
                </div>
            </footer>
        </form>
    );
}
