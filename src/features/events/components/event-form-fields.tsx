"use client";

import {
    CalendarDays,
    FileText,
    ImageIcon,
    MapPin,
    ShieldCheck,
    Square,
    Users,
} from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";
import { Controller, type Control, type UseFormReturn } from "react-hook-form";

import { EventBannerField } from "@/features/events/components/event-banner-field";
import { EventLocationField } from "@/features/events/components/event-location-field";
import type { EventLocationValue } from "@/features/events/components/event-location-picker";
import { toPeruDateTimeInput } from "@/features/events/lib/event-date-time";
import type { EventFormValues } from "@/features/events/schemas/event.schemas";
import { FormField } from "@/shared/components/forms/form-field";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { Input } from "@/shared/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";
import { Textarea } from "@/shared/components/ui/textarea";
import { DatePicker } from "@/shared/components/ui/date-picker";
import { cn } from "@/shared/lib/utils";

export const DEFAULT_EVENT_LOCATION: EventLocationValue = {
    venueName: "",
    address: "",
    cityId: 1,
    latitude: -12.046374,
    longitude: -77.042793,
    locationConfirmed: false,
};

interface EventFormFieldsProps {
    categories: { slug: string; name: string }[];
    form: UseFormReturn<EventFormValues>;
    bannerFile: File | null;
    squareImageFile: File | null;
    onSquareImageChange(file: File | null): void;
    onSquareImageError(message: string | null): void;
    onRemoveSquareImage?(): void;
    currentBannerUrl?: string | null;
    disabled: boolean;
    ageRestrictionLocked?: boolean;
    renderSections?(sections: Record<"details" | "schedule" | "location", ReactNode>): ReactNode;
    requireFutureStart?: boolean;
    onBannerChange(file: File | null): void;
    onBannerError(message: string | null): void;
}

function SectionHeading({
    title,
    icon,
    detail,
}: {
    title: string;
    icon: ReactNode;
    detail?: string;
}) {
    return (
        <header className="flex items-center gap-3">
            <span
                className="text-meevent-ink grid size-9 shrink-0 place-items-center rounded-sm bg-rose-100/65"
                aria-hidden="true"
            >
                {icon}
            </span>
            <div className="min-w-0">
                <h2 className="text-base font-semibold tracking-tight text-neutral-950 sm:text-lg">
                    {title}
                </h2>
                {detail && <p className="text-xs text-neutral-600">{detail}</p>}
            </div>
        </header>
    );
}

type EventDateName = "startsAt" | "endsAt" | "salesOpenAt" | "salesCloseAt";

function EventDateField({
    name,
    label,
    control,
    error,
    disabled,
    min,
    max,
}: {
    name: EventDateName;
    label: string;
    control: Control<EventFormValues>;
    error?: string;
    disabled: boolean;
    min?: string;
    max?: string;
}) {
    return (
        <FormField id={name} label={label} error={error}>
            <Controller
                name={name}
                control={control}
                render={({ field }) => (
                    <DatePicker
                        id={name}
                        label={label}
                        withTime
                        className="rounded-sm"
                        disabled={disabled}
                        aria-invalid={!!error}
                        aria-describedby={error ? name + "-error" : undefined}
                        min={min}
                        max={max}
                        ref={field.ref}
                        value={field.value}
                        onChange={field.onChange}
                    />
                )}
            />
        </FormField>
    );
}

export function EventFormFields({
    categories,
    form,
    bannerFile,
    squareImageFile,
    onSquareImageChange,
    onSquareImageError,
    onRemoveSquareImage,
    currentBannerUrl,
    disabled,
    ageRestrictionLocked = false,
    renderSections,
    requireFutureStart = false,
    onBannerChange,
    onBannerError,
}: EventFormFieldsProps) {
    const {
        register,
        control,
        watch,
        setValue,
        trigger,
        formState: { errors },
    } = form;
    const location: EventLocationValue = {
        venueName: watch("venueName"),
        address: watch("address"),
        cityId: watch("cityId"),
        latitude: watch("latitude"),
        longitude: watch("longitude"),
        locationConfirmed: watch("locationConfirmed"),
    };
    const handleLocationChange = useCallback(
        (nextLocation: EventLocationValue) => {
            const options = { shouldDirty: true };
            setValue("venueName", nextLocation.venueName, options);
            setValue("address", nextLocation.address, options);
            setValue("cityId", nextLocation.cityId, options);
            setValue("latitude", nextLocation.latitude, options);
            setValue("longitude", nextLocation.longitude, options);
            setValue("locationConfirmed", nextLocation.locationConfirmed, options);
            void trigger([
                "venueName",
                "address",
                "cityId",
                "latitude",
                "longitude",
                "locationConfirmed",
            ]);
        },
        [setValue, trigger]
    );
    const [minimumDateTime] = useState(() =>
        requireFutureStart ? toPeruDateTimeInput(new Date(Date.now() + 60_000)) : undefined
    );
    const [salesExpanded, setSalesExpanded] = useState(false);
    const hasSalesErrors = Boolean(errors.salesOpenAt || errors.salesCloseAt);
    const startsAt = watch("startsAt");
    const salesOpenAt = watch("salesOpenAt");
    const salesConfigured = Boolean(salesOpenAt || watch("salesCloseAt"));

    const details = (
        <div className="grid min-w-0 gap-5 sm:gap-6">
            <section className="flex min-w-0 flex-col gap-4">
                <SectionHeading
                    title="Información principal"
                    icon={<FileText className="size-[18px]" />}
                />
                <FormField id="title" label="Título" error={errors.title?.message}>
                    <Input
                        id="title"
                        className="h-10 rounded-sm"
                        maxLength={180}
                        placeholder="Ej. Festival de música en Lima"
                        aria-invalid={!!errors.title}
                        aria-describedby={errors.title ? "title-error" : undefined}
                        disabled={disabled}
                        {...register("title")}
                    />
                </FormField>
                <FormField id="categorySlug" label="Categoría" error={errors.categorySlug?.message}>
                    <Controller
                        name="categorySlug"
                        control={control}
                        render={({ field }) => (
                            <Select
                                value={field.value || undefined}
                                onValueChange={field.onChange}
                                disabled={disabled || !categories.length}
                            >
                                <SelectTrigger
                                    id="categorySlug"
                                    className="h-10 w-full rounded-sm"
                                    aria-invalid={!!errors.categorySlug}
                                >
                                    <SelectValue
                                        placeholder={
                                            categories.length
                                                ? "Selecciona una categoría"
                                                : "Categorías no disponibles"
                                        }
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    {categories.map((category) => (
                                        <SelectItem key={category.slug} value={category.slug}>
                                            {category.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    />
                </FormField>
                <FormField
                    id="description"
                    label="Descripción"
                    error={errors.description?.message}
                    hint="Máximo 2000 caracteres."
                >
                    <Textarea
                        id="description"
                        maxLength={2000}
                        placeholder="Describe la experiencia, programación y datos importantes del evento"
                        aria-invalid={!!errors.description}
                        disabled={disabled}
                        aria-describedby={
                            errors.description ? "description-error" : "description-hint"
                        }
                        className="block [field-sizing:fixed] min-h-24 resize-y overflow-y-auto rounded-sm"
                        {...register("description")}
                    />
                </FormField>
                <FormField id="adultsOnly" label="Público del evento">
                    <Controller
                        control={control}
                        name="adultsOnly"
                        render={({ field }) => (
                            <Select
                                value={field.value ? "18" : "all"}
                                onValueChange={(value) => field.onChange(value === "18")}
                                disabled={disabled || ageRestrictionLocked}
                            >
                                <SelectTrigger
                                    id="adultsOnly"
                                    ref={field.ref}
                                    onBlur={field.onBlur}
                                    className="border-input bg-background focus-visible:ring-meevent-primary/40 h-10 rounded-sm border px-3 text-sm focus-visible:ring-2"
                                >
                                    <SelectValue>
                                        <span className="flex items-center gap-2">
                                            {field.value ? (
                                                <ShieldCheck
                                                    aria-hidden="true"
                                                    className="text-meevent-ink size-4 shrink-0"
                                                />
                                            ) : (
                                                <Users
                                                    aria-hidden="true"
                                                    className="text-meevent-ink size-4 shrink-0"
                                                />
                                            )}
                                            {field.value ? "Solo 18 años o más" : "Todo público"}
                                        </span>
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all" textValue="Todo público">
                                        <span className="flex items-center gap-2">
                                            <Users
                                                aria-hidden="true"
                                                className="text-meevent-ink size-4 shrink-0"
                                            />
                                            Todo público
                                        </span>
                                    </SelectItem>
                                    <SelectItem value="18" textValue="Solo 18 años o más">
                                        <span className="flex items-center gap-2">
                                            <ShieldCheck
                                                aria-hidden="true"
                                                className="text-meevent-ink size-4 shrink-0"
                                            />
                                            Solo 18 años o más
                                        </span>
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        )}
                    />
                </FormField>
            </section>
            <div className="border-t border-neutral-200 pt-4">
                <div className="grid gap-4 @3xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] @3xl:grid-rows-[auto_1fr] @3xl:gap-x-5 @3xl:gap-y-2">
                    <EventBannerField
                        heading={
                            <SectionHeading
                                title="Portada panorámica"
                                detail="Para la ficha del evento"
                                icon={<ImageIcon className="size-[18px]" />}
                            />
                        }
                        file={bannerFile}
                        currentUrl={currentBannerUrl}
                        error={errors.bannerUrl?.message}
                        disabled={disabled}
                        onChange={onBannerChange}
                        onError={onBannerError}
                    />
                    <EventBannerField
                        format="square"
                        heading={
                            <SectionHeading
                                title="Imagen cuadrada"
                                detail="Opcional · Para el catálogo"
                                icon={<Square className="size-[18px]" />}
                            />
                        }
                        file={squareImageFile}
                        currentUrl={watch("squareImageUrl")}
                        error={errors.squareImageUrl?.message}
                        disabled={disabled}
                        onChange={onSquareImageChange}
                        onError={onSquareImageError}
                        onRemoveSaved={onRemoveSquareImage}
                    />
                </div>
            </div>
        </div>
    );
    const schedule = (
        <section
            className={cn(
                "@container min-w-0 space-y-4",
                !renderSections && "border-t border-neutral-200 pt-5"
            )}
        >
            <SectionHeading
                title="Fecha y hora"
                detail="Hora de Lima, Perú"
                icon={<CalendarDays className="size-[18px]" />}
            />
            <div className="grid gap-3 @sm:grid-cols-2">
                <EventDateField
                    name="startsAt"
                    label="Inicio del evento"
                    control={control}
                    error={errors.startsAt?.message}
                    disabled={disabled}
                    min={minimumDateTime}
                />
                <EventDateField
                    name="endsAt"
                    label="Fin del evento"
                    control={control}
                    error={errors.endsAt?.message}
                    disabled={disabled}
                    min={startsAt || minimumDateTime}
                />
            </div>
            <Accordion
                type="single"
                collapsible
                value={salesExpanded || hasSalesErrors ? "sales" : ""}
                onValueChange={(value) => setSalesExpanded(value === "sales")}
                className="overflow-hidden rounded-sm border border-neutral-200 bg-white"
            >
                <AccordionItem value="sales">
                    <AccordionTrigger className="group items-center gap-2 px-3 py-2.5 hover:bg-neutral-50 hover:no-underline">
                        <span className="min-w-0 flex-1">Ventana de ventas</span>
                        <span
                            className={cn(
                                "text-xs font-normal",
                                hasSalesErrors ? "text-red-700" : "text-neutral-600"
                            )}
                        >
                            {hasSalesErrors
                                ? "Por revisar"
                                : salesConfigured
                                  ? "Configurada"
                                  : "Opcional"}
                        </span>
                    </AccordionTrigger>
                    <AccordionContent className="px-3 pt-2.5">
                        <div className="grid gap-3 @sm:grid-cols-2">
                            <EventDateField
                                name="salesOpenAt"
                                label="Apertura de ventas"
                                control={control}
                                error={errors.salesOpenAt?.message}
                                disabled={disabled}
                            />
                            <EventDateField
                                name="salesCloseAt"
                                label="Cierre de ventas"
                                control={control}
                                error={errors.salesCloseAt?.message}
                                disabled={disabled}
                                min={salesOpenAt || undefined}
                                max={startsAt || undefined}
                            />
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </section>
    );
    const locationFields = (
        <section
            className={cn(
                "min-w-0 space-y-4",
                !renderSections && "border-t border-neutral-200 pt-5"
            )}
        >
            <SectionHeading title="Ubicación" icon={<MapPin className="size-[18px]" />} />
            <EventLocationField
                value={location}
                disabled={disabled}
                errors={{
                    venueName: errors.venueName?.message,
                    address: errors.address?.message,
                    cityId: errors.cityId?.message,
                    latitude: errors.latitude?.message,
                    longitude: errors.longitude?.message,
                    locationConfirmed: errors.locationConfirmed?.message,
                }}
                onChange={handleLocationChange}
            />
        </section>
    );

    return (
        <div className="@container grid gap-6 sm:gap-7 [&_label[for]]:block">
            <input type="hidden" {...register("bannerUrl")} />
            <input type="hidden" {...register("squareImageUrl")} />
            <input type="hidden" {...register("latitude", { valueAsNumber: true })} />
            <input type="hidden" {...register("longitude", { valueAsNumber: true })} />
            <input type="checkbox" hidden {...register("locationConfirmed")} />

            {renderSections ? (
                renderSections({ details, schedule, location: locationFields })
            ) : (
                <>
                    {details}
                    <div className="grid gap-5 sm:gap-7 @2xl:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] @2xl:gap-x-5 @4xl:gap-x-8">
                        {schedule}
                        {locationFields}
                    </div>
                </>
            )}
        </div>
    );
}
