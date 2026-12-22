"use client";
import Image from "next/image";
import { ArrowRight, ChevronDown, CircleAlert, Clock3, FilePenLine, Pencil } from "lucide-react";
import { eventWorkflowAction } from "@/features/events/actions/workflow.actions";
import { EventEditForm } from "@/features/events/components/event-edit-form";
import { MutationForm } from "@/features/events/components/workflow-controls";
import type { EventChange } from "@/features/events/schemas/workflow.schemas";
import type { EventResponseDto } from "@/features/events/types/event-api.types";
import { workflowLabel } from "@/features/events/lib/workflow-labels";
import { displayDate } from "@/features/admissions/lib/view";
import { PERU_DEPARTMENTS } from "@/shared/constants/peru-departments";
import { trustedCloudinaryImage } from "@/shared/lib/cloudinary-image";
import { cn } from "@/shared/lib/utils";
import accordionStyles from "@/features/organizer/components/event-configuration-accordion.module.css";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";

const proposalFields = [
    { key: "title", api: "title", label: "Nombre del evento" },
    { key: "categorySlug", api: "category_slug", label: "Categoría", format: "category" },
    { key: "description", api: "description", label: "Descripción" },
    { key: "startsAt", api: "starts_at", label: "Inicio del evento · Lima", format: "date" },
    { key: "endsAt", api: "ends_at", label: "Fin del evento · Lima", format: "date" },
    { key: "venueName", api: "venue_name", label: "Recinto" },
    { key: "address", api: "address", label: "Dirección" },
    { key: "cityId", api: "city_id", label: "Departamento", format: "department" },
    { key: "salesOpenAt", api: "sales_open_at", label: "Apertura de ventas", format: "date" },
    { key: "salesCloseAt", api: "sales_close_at", label: "Cierre de ventas", format: "date" },
    { key: "adultsOnly", api: "adults_only", label: "Público del evento", format: "audience" },
    { key: "bannerUrl", api: "banner_url", label: "Portada rectangular", format: "image" },
    { key: "squareImageUrl", api: "square_image_url", label: "Portada cuadrada", format: "image" },
] as const;

function proposalValue(
    value: unknown,
    format?: string,
    categories: { slug: string; name: string }[] = []
) {
    if (value == null || value === "") return "Sin especificar";
    if (format === "date" && typeof value === "string") return displayDate(value);
    if (format === "category")
        return categories.find((category) => category.slug === value)?.name ?? String(value);
    if (format === "department")
        return (
            PERU_DEPARTMENTS.find(({ id }) => id === Number(value))?.name ??
            "Departamento sin identificar"
        );
    if (format === "audience") return value === true ? "Solo mayores de 18 años" : "Todo público";
    if (format === "image") {
        const src = typeof value === "string" ? trustedCloudinaryImage(value) : null;
        if (!src) return "Imagen no disponible";
        return (
            <span className="relative block aspect-video w-full max-w-64 overflow-hidden rounded-md bg-neutral-100">
                <Image src={src} alt="" fill sizes="256px" className="object-contain" />
            </span>
        );
    }
    return typeof value === "string" || typeof value === "number"
        ? String(value)
        : "Sin información";
}

function ProposalContent({
    event,
    change,
    categories,
}: {
    event: EventResponseDto;
    change: EventChange;
    categories: { slug: string; name: string }[];
}) {
    const current =
        (change.status === "DRAFT" || change.status === "PENDING") &&
        change.sourceVersion === event.contentVersion;
    const comparable = Boolean(change.previousData) || current;
    function previous(key: keyof EventResponseDto, api: string) {
        if (change.previousData)
            return change.previousData[api] ?? change.previousData[key] ?? null;
        return event[key] ?? null;
    }
    const fields = comparable
        ? proposalFields.flatMap((field) => {
              const key = Object.hasOwn(change.proposedData, field.api) ? field.api : field.key;
              const before = previous(field.key, field.api);
              const removedSquare =
                  field.key === "squareImageUrl" && Boolean(change.previousData) && before != null;
              if (!Object.hasOwn(change.proposedData, key) && !removedSquare) return [];
              const after = change.proposedData[key] ?? null;
              const format = "format" in field ? field.format : undefined;
              const same =
                  format === "date" && typeof before === "string" && typeof after === "string"
                      ? Date.parse(before) === Date.parse(after)
                      : before === after;
              return same ? [] : [{ ...field, before, after, format }];
          })
        : [];
    const locationMoved =
        comparable &&
        (["latitude", "longitude"] as const).some(
            (key) =>
                Object.hasOwn(change.proposedData, key) &&
                Number(previous(key, key)) !== Number(change.proposedData[key])
        );
    const locationFields = fields.filter(({ key }) =>
        ["venueName", "address", "cityId"].includes(key)
    );
    const visibleCount =
        fields.length - locationFields.length + Number(locationFields.length > 0 || locationMoved);

    return (
        <details className="group rounded-md border border-neutral-200 bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-neutral-900 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2">
                    <FilePenLine className="text-meevent-ink size-4" aria-hidden="true" />
                    Contenido propuesto
                </span>
                <span className="flex items-center gap-2 text-xs font-normal text-neutral-600">
                    {comparable && `${visibleCount} ${visibleCount === 1 ? "cambio" : "cambios"}`}
                    <ChevronDown className="size-4 group-open:rotate-180" aria-hidden="true" />
                </span>
            </summary>
            <div className="border-t border-neutral-200 p-3 sm:p-4">
                <p className="mb-3 text-xs leading-relaxed text-neutral-600">
                    {comparable
                        ? "Cambios registrados en la propuesta."
                        : "El historial de diferencias no está disponible para esta propuesta."}
                </p>
                {visibleCount ? (
                    <dl className="grid gap-3 sm:grid-cols-2">
                        {(locationFields.length > 0 || locationMoved) && (
                            <div className="space-y-2 rounded-md border border-neutral-200 p-3 sm:col-span-2">
                                <dt className="text-xs font-semibold text-neutral-700">
                                    Ubicación
                                </dt>
                                <dd className="grid gap-3 text-sm sm:grid-cols-2">
                                    {[false, true].map((after) => (
                                        <div
                                            key={String(after)}
                                            className={cn(
                                                "min-w-0 rounded-md p-3 wrap-anywhere",
                                                after ? "bg-rose-50/70" : "bg-neutral-50"
                                            )}
                                        >
                                            <span className="mb-1 block text-xs font-medium text-neutral-600">
                                                {after ? "Propuesto" : "Anterior"}
                                            </span>
                                            {(["venueName", "address", "cityId"] as const).map(
                                                (key) => {
                                                    const field = proposalFields.find(
                                                        (item) => item.key === key
                                                    )!;
                                                    const value = after
                                                        ? (change.proposedData[field.api] ??
                                                          change.proposedData[key] ??
                                                          previous(key, field.api))
                                                        : previous(key, field.api);
                                                    return (
                                                        <p
                                                            key={key}
                                                            className={
                                                                key === "venueName"
                                                                    ? "font-semibold"
                                                                    : "text-neutral-700"
                                                            }
                                                        >
                                                            {proposalValue(
                                                                value,
                                                                key === "cityId"
                                                                    ? "department"
                                                                    : undefined,
                                                                categories
                                                            )}
                                                        </p>
                                                    );
                                                }
                                            )}
                                            {after && locationMoved && (
                                                <p className="text-meevent-ink mt-1 text-xs">
                                                    Punto del mapa actualizado
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </dd>
                            </div>
                        )}
                        {fields
                            .filter(({ key }) => !["venueName", "address", "cityId"].includes(key))
                            .map(({ key, label, before, after, format }) => (
                                <div
                                    key={key}
                                    className={cn(
                                        "space-y-2 rounded-md border border-neutral-200 p-3",
                                        (format === "image" || key === "description") &&
                                            "sm:col-span-2"
                                    )}
                                >
                                    <dt className="text-xs font-semibold text-neutral-700">
                                        {label}
                                    </dt>
                                    <dd
                                        className={cn(
                                            "grid min-w-0 gap-2 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap",
                                            comparable &&
                                                "sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-start"
                                        )}
                                    >
                                        {comparable && (
                                            <>
                                                <div className="min-w-0 rounded-md bg-neutral-50 p-3 text-neutral-600">
                                                    <span className="mb-1 block text-xs font-medium">
                                                        Anterior
                                                    </span>
                                                    {proposalValue(before, format, categories)}
                                                </div>
                                                <ArrowRight
                                                    className="hidden size-4 self-center text-neutral-400 sm:block"
                                                    aria-hidden="true"
                                                />
                                            </>
                                        )}
                                        <div className="min-w-0 rounded-md border border-rose-100 bg-rose-50/50 p-3 text-neutral-900">
                                            {comparable && (
                                                <span className="text-meevent-ink mb-1 block text-xs font-medium">
                                                    Propuesto
                                                </span>
                                            )}
                                            {proposalValue(after, format, categories)}
                                        </div>
                                    </dd>
                                </div>
                            ))}
                    </dl>
                ) : (
                    <p className="text-sm text-neutral-600">
                        {comparable
                            ? "No hay diferencias visibles en esta propuesta."
                            : "Consulta el motivo y la respuesta de Meevent."}
                    </p>
                )}
            </div>
        </details>
    );
}

export function EventChanges({
    categories,
    event,
    changes,
    now,
}: {
    categories: { slug: string; name: string }[];
    event: EventResponseDto;
    changes: EventChange[];
    now: number;
}) {
    const open = changes.some((c) => c.status === "DRAFT" || c.status === "PENDING");
    const canPrepare =
        event.status === "PUBLISHED" &&
        event.deletedAt === null &&
        !event.salesPaused &&
        event.startsAt !== null &&
        Date.parse(event.startsAt) > now &&
        !open;
    if (!canPrepare && !changes.length) return null;

    return (
        <section aria-label="Propuestas de cambio" className="space-y-4">
            {canPrepare && (
                <Accordion type="single" collapsible className={accordionStyles.root}>
                    <AccordionItem
                        value="editar-informacion"
                        className="rounded-lg border border-neutral-200 bg-white last:border-b"
                    >
                        <AccordionTrigger className="text-meevent-ink cursor-pointer items-center px-4 py-3 font-semibold hover:bg-rose-50 hover:no-underline">
                            <span className="flex items-center gap-2">
                                <Pencil className="size-4 shrink-0" aria-hidden="true" />
                                Editar información
                            </span>
                        </AccordionTrigger>
                        <AccordionContent forceMount data-keep-mounted="true" className="p-0">
                            <div className="min-h-0 overflow-hidden">
                                <div className="space-y-5 border-t border-neutral-200 px-4 py-5 sm:px-6">
                                    <EventEditForm
                                        categories={categories}
                                        key={event.contentVersion}
                                        event={event}
                                        proposal
                                    />
                                </div>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            )}
            {changes.length > 0 && (
                <h3 className="text-base font-semibold">Propuestas de cambio</h3>
            )}
            {changes.map((change) => (
                <article
                    key={change.id}
                    className="min-w-0 overflow-hidden rounded-lg border border-neutral-200 bg-white"
                >
                    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 bg-neutral-50 px-4 py-3.5 sm:px-5">
                        <div className="flex min-w-0 items-center gap-3">
                            <span className="text-meevent-ink grid size-9 shrink-0 place-items-center rounded-md bg-rose-100">
                                <FilePenLine className="size-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                                <h4 className="font-semibold">Propuesta #{change.id}</h4>
                                <p className="text-xs text-neutral-600">
                                    {change.essential ? "Cambio esencial" : "Revisión de contenido"}
                                </p>
                            </div>
                        </div>
                        <span
                            className={cn(
                                "rounded-full px-2.5 py-1 text-xs font-semibold",
                                change.status === "PENDING"
                                    ? "bg-amber-100 text-amber-900"
                                    : change.status === "APPROVED"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : change.status === "REJECTED"
                                        ? "bg-rose-100 text-rose-800"
                                        : "bg-neutral-200 text-neutral-700"
                            )}
                        >
                            {change.status === "PENDING"
                                ? "En revisión"
                                : workflowLabel(change.status)}
                        </span>
                    </header>
                    <div className="space-y-4 p-4 sm:p-5">
                        <div>
                            <p className="text-xs font-medium text-neutral-600">
                                Motivo del cambio
                            </p>
                            <p className="mt-1 text-sm font-medium wrap-anywhere whitespace-pre-wrap">
                                {change.reason}
                            </p>
                            {change.submittedAt && (
                                <p className="mt-2 flex items-center gap-1.5 text-xs text-neutral-600">
                                    <Clock3 className="size-3.5" aria-hidden="true" /> Enviada el{" "}
                                    {displayDate(change.submittedAt)}
                                </p>
                            )}
                        </div>
                        {change.decisionReason && (
                            <p className="rounded-md bg-neutral-50 p-3 text-sm wrap-anywhere">
                                <strong>Respuesta de Meevent</strong>
                                <br />
                                {change.decisionReason}
                            </p>
                        )}
                        <ProposalContent event={event} change={change} categories={categories} />
                        {change.essential && change.status === "PENDING" && (
                            <p className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm leading-relaxed text-amber-950">
                                <CircleAlert
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                La venta de entradas permanece pausada durante la revisión y la
                                comunicación del cambio.
                            </p>
                        )}
                        {["DRAFT", "PENDING"].includes(change.status) && (
                            <div
                                className={cn(
                                    "grid items-end gap-3 border-t border-neutral-100 pt-3",
                                    change.status === "DRAFT"
                                        ? "sm:grid-cols-[minmax(0,1fr)_auto]"
                                        : "justify-end"
                                )}
                            >
                                {change.status === "DRAFT" && (
                                    <MutationForm
                                        submit="Enviar cambio a revisión"
                                        submitClassName="w-full sm:w-auto"
                                        confirm={
                                            change.essential
                                                ? "Las ventas se pausarán inmediatamente y el evento dejará de aparecer en el catálogo. Si aprobamos el cambio, avisaremos a los compradores y podrán solicitar la devolución de sus entradas afectadas. Los cambios esenciales requieren al menos 72 horas de anticipación. ¿Confirmas el envío?"
                                                : "Enviaremos el contenido a revisión. La información vigente y las ventas se mantienen mientras revisamos la propuesta. Si el equipo determina que afecta condiciones esenciales, se aplicarán las reglas de pausa y devoluciones. ¿Confirmas el envío?"
                                        }
                                        action={() =>
                                            eventWorkflowAction(event.id, {
                                                kind: "submit-change",
                                                id: change.id,
                                                acknowledge: true,
                                            })
                                        }
                                    />
                                )}
                                <MutationForm
                                    submit="Retirar propuesta"
                                    variant="outline"
                                    submitClassName="w-full sm:w-auto"
                                    destructiveConfirmation
                                    confirm="Se retirará sin aplicar su contenido al evento. ¿Continuar?"
                                    action={() =>
                                        eventWorkflowAction(event.id, {
                                            kind: "withdraw-change",
                                            id: change.id,
                                        })
                                    }
                                />
                            </div>
                        )}
                    </div>
                </article>
            ))}
        </section>
    );
}
