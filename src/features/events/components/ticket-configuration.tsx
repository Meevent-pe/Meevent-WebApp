"use client";

import { Copy, Ellipsis, Eye, Pencil, Plus, Ticket, Trash2, Ban } from "lucide-react";
import { useRouter } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { soles } from "@/features/admissions/lib/view";
import { eventWorkflowAction } from "@/features/events/actions/workflow.actions";
import { workflowLabel } from "@/features/events/lib/workflow-labels";
import { configurationEditable, type TicketType } from "@/features/events/schemas/workflow.schemas";
import type { EventResponseDto } from "@/features/events/types/event-api.types";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Button } from "@/shared/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/shared/components/ui/sheet";
import { Spinner } from "@/shared/components/ui/spinner";
import { cn } from "@/shared/lib/utils";
import { TicketTypeEditor, type TicketEditorMode, type TicketInput } from "./ticket-type-editor";

type TicketOperation = TicketEditorMode | { kind: "delete" | "deactivate"; ticket: TicketType };

const menuItem =
    "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-neutral-100";

function TicketActions({
    ticket,
    canEdit,
    canCreate,
    onChoose,
}: {
    ticket: TicketType;
    canEdit: boolean;
    canCreate: boolean;
    onChoose(operation: TicketOperation, trigger: HTMLButtonElement | null): void;
}) {
    const trigger = useRef<HTMLButtonElement>(null);
    const movingToDialog = useRef(false);

    function choose(kind: "edit" | "duplicate" | "deactivate" | "delete") {
        movingToDialog.current = true;
        onChoose({ kind, ticket }, trigger.current);
    }

    return (
        <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger asChild>
                <Button
                    ref={trigger}
                    variant="ghost"
                    size="sm"
                    className="size-9 p-0"
                    aria-label={"Acciones de " + ticket.name}
                >
                    <Ellipsis className="size-5" aria-hidden="true" />
                </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
                <DropdownMenu.Content
                    align="end"
                    sideOffset={5}
                    className="bg-background text-foreground z-50 min-w-44 rounded-xl border border-neutral-200 p-1 shadow-md"
                    onCloseAutoFocus={(event) => {
                        if (movingToDialog.current) event.preventDefault();
                        movingToDialog.current = false;
                    }}
                >
                    <DropdownMenu.Item className={menuItem} onSelect={() => choose("edit")}>
                        {canEdit ? (
                            <Pencil className="size-4" aria-hidden="true" />
                        ) : (
                            <Eye className="size-4" aria-hidden="true" />
                        )}
                        {canEdit ? "Editar entrada" : "Ver entrada"}
                    </DropdownMenu.Item>
                    {canCreate && (
                        <DropdownMenu.Item
                            className={menuItem}
                            onSelect={() => choose("duplicate")}
                        >
                            <Copy className="size-4" aria-hidden="true" /> Duplicar entrada
                        </DropdownMenu.Item>
                    )}
                    {canEdit && ticket.isActive && (
                        <DropdownMenu.Item
                            className={menuItem}
                            onSelect={() => choose("deactivate")}
                        >
                            <Ban className="size-4" aria-hidden="true" /> Desactivar
                        </DropdownMenu.Item>
                    )}
                    {canCreate && (
                        <DropdownMenu.Item
                            className={cn(menuItem, "text-red-700 data-[highlighted]:bg-red-50")}
                            onSelect={() => choose("delete")}
                        >
                            <Trash2 className="size-4" aria-hidden="true" /> Eliminar
                        </DropdownMenu.Item>
                    )}
                </DropdownMenu.Content>
            </DropdownMenu.Portal>
        </DropdownMenu.Root>
    );
}

function TicketStatus({ ticket }: { ticket: TicketType }) {
    const open = ticket.isActive && ticket.salesStatus === "ON_SALE";
    const label = !ticket.isActive
        ? "Desactivada"
        : ticket.salesStatus === "SALES_ENDED"
          ? "Venta cerrada"
          : workflowLabel(ticket.salesStatus);

    return (
        <span
            className={cn(
                "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
                open ? "bg-emerald-50 text-emerald-800" : "bg-neutral-100 text-neutral-700"
            )}
        >
            {label}
        </span>
    );
}

export function TicketConfiguration({
    event,
    tickets,
}: {
    event: EventResponseDto;
    tickets: TicketType[];
}) {
    const id = useId();
    const toastId = `event-tickets-${event.id}`;
    const router = useRouter();
    const [operation, setOperation] = useState<TicketOperation>();
    const [pending, start] = useTransition();
    const inFlight = useRef(false);
    const sectionHeading = useRef<HTMLHeadingElement>(null);
    const addButton = useRef<HTMLButtonElement>(null);
    const returnTo = useRef<HTMLButtonElement | null>(null);
    const canEdit =
        event.reviewStatus !== "IN_REVIEW" &&
        event.deletedAt === null &&
        event.status !== "CANCELLED" &&
        event.status !== "CLOSED" &&
        event.situation !== "FINISHED";
    const canCreate = canEdit && configurationEditable(event);
    const editor =
        operation?.kind === "edit" ||
        operation?.kind === "duplicate" ||
        operation?.kind === "create"
            ? operation
            : undefined;
    const confirmation =
        operation?.kind === "delete" || operation?.kind === "deactivate" ? operation : undefined;
    const isDeletion = confirmation?.kind === "delete";

    function choose(next: TicketOperation, trigger: HTMLButtonElement | null) {
        returnTo.current = trigger;
        setOperation(next);
    }

    function restoreFocus(event: Event) {
        event.preventDefault();
        const button = returnTo.current;
        if (button?.isConnected && button.getAttribute("aria-disabled") !== "true") {
            button.focus();
        } else {
            (addButton.current ?? sectionHeading.current)?.focus();
        }
    }

    function close() {
        if (!inFlight.current) setOperation(undefined);
    }

    function execute(command: unknown, success: string) {
        if (inFlight.current) return;
        inFlight.current = true;
        start(async () => {
            try {
                const result = await eventWorkflowAction(event.id, command);
                if (!result.success) {
                    toast.error(result.message, {
                        id: toastId,
                        description: result.traceId && `Código de seguimiento: ${result.traceId}`,
                    });
                    return;
                }
                toast.success(success, { id: toastId, description: undefined });
                setOperation(undefined);
                router.refresh();
            } catch {
                toast.error("No se pudo completar la operación. Vuelve a intentarlo.", {
                    id: toastId,
                    description: undefined,
                });
            } finally {
                inFlight.current = false;
            }
        });
    }

    function save(input: TicketInput) {
        if (!editor || !canEdit || (editor.kind !== "edit" && !canCreate)) return;
        if (editor.kind === "edit") {
            execute(
                { kind: "update-ticket", id: editor.ticket.id, data: input },
                "Guardaste los cambios en la entrada."
            );
        } else {
            execute(
                { kind: "create-ticket", data: input },
                editor.kind === "duplicate"
                    ? "Agregaste la entrada duplicada."
                    : "Agregaste un tipo de entrada."
            );
        }
    }

    return (
        <section aria-labelledby={id} className="space-y-4">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                    <h2
                        id={id}
                        ref={sectionHeading}
                        tabIndex={-1}
                        className="text-lg font-semibold tracking-tight"
                    >
                        Tipos de entrada
                    </h2>
                    {!canEdit && (
                        <p className="text-sm text-neutral-600">
                            La edición de entradas está bloqueada en el estado actual del evento.
                        </p>
                    )}
                    {canEdit && !canCreate && (
                        <p className="text-sm text-neutral-600">
                            Después de publicar, puedes ajustar el cupo, el máximo por persona o
                            desactivar entradas.
                        </p>
                    )}
                </div>
                {canCreate && (
                    <Button
                        ref={addButton}
                        className="bg-meevent-ink hover:bg-meevent-ink/90"
                        onClick={() => choose({ kind: "create" }, addButton.current)}
                    >
                        <Plus className="size-4" aria-hidden="true" /> Agregar entrada
                    </Button>
                )}
            </header>

            {tickets.length ? (
                <div className="@container overflow-hidden rounded-md border border-neutral-200 bg-white">
                    <table className="w-full table-fixed text-left text-sm">
                        <caption className="sr-only">
                            Entradas configuradas para este evento
                        </caption>
                        <thead className="border-b border-neutral-200 bg-neutral-50 text-xs text-neutral-600">
                            <tr>
                                <th scope="col" className="px-3 py-3 font-semibold sm:px-4">
                                    Entrada
                                </th>
                                <th
                                    scope="col"
                                    className="w-23 py-3 text-center font-semibold sm:w-28 sm:px-2"
                                >
                                    Precio
                                </th>
                                <th
                                    scope="col"
                                    className="hidden w-18 px-2 py-3 text-center font-semibold @xl:table-cell"
                                >
                                    Cupo
                                </th>
                                <th
                                    scope="col"
                                    className="hidden w-22 px-2 py-3 text-center font-semibold @xl:table-cell"
                                >
                                    Disponibles
                                </th>
                                <th
                                    scope="col"
                                    className="hidden w-31 px-3 py-3 text-center font-semibold @xl:table-cell"
                                >
                                    Estado
                                </th>
                                <th scope="col" className="w-12 sm:w-14">
                                    <span className="sr-only">Acciones</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100">
                            {tickets.map((ticket) => (
                                <tr
                                    key={ticket.id}
                                    className="transition-colors hover:bg-neutral-50/70"
                                >
                                    <th
                                        scope="row"
                                        className="px-3 py-3 text-left font-semibold wrap-anywhere text-neutral-900 sm:px-4"
                                    >
                                        {ticket.name}
                                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 @xl:hidden">
                                            <TicketStatus ticket={ticket} />
                                            <span className="text-xs font-normal text-neutral-600">
                                                {ticket.quantityAvailable} de {ticket.quantityTotal}{" "}
                                                disponibles
                                            </span>
                                        </div>
                                    </th>
                                    <td className="py-3 text-center font-medium whitespace-nowrap tabular-nums sm:px-2">
                                        {ticket.priceCents === 0
                                            ? "Gratis"
                                            : soles(ticket.priceCents)}
                                    </td>
                                    <td className="hidden px-2 py-3 text-center tabular-nums @xl:table-cell">
                                        {ticket.quantityTotal}
                                    </td>
                                    <td className="hidden px-2 py-3 text-center tabular-nums @xl:table-cell">
                                        {ticket.quantityAvailable}
                                    </td>
                                    <td className="hidden px-3 py-3 text-center @xl:table-cell">
                                        <TicketStatus ticket={ticket} />
                                    </td>
                                    <td className="pr-2 text-right sm:pr-3">
                                        <TicketActions
                                            ticket={ticket}
                                            canEdit={canEdit}
                                            canCreate={canCreate}
                                            onChoose={choose}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="flex items-center gap-3 rounded-md border border-dashed border-neutral-200 bg-white px-4 py-5 text-sm text-neutral-700">
                    <Ticket className="text-meevent-ink size-5 shrink-0" aria-hidden="true" />
                    Aún no hay tipos de entrada.
                </div>
            )}

            <Sheet
                open={Boolean(editor)}
                onOpenChange={(open) => {
                    if (!open) close();
                }}
            >
                {editor && (
                    <SheetContent
                        side="right"
                        showCloseButton={false}
                        onCloseAutoFocus={restoreFocus}
                        onPointerDownOutside={(event) => event.preventDefault()}
                        className="w-full gap-0 overflow-hidden sm:max-w-xl"
                    >
                        <SheetHeader className="px-4 pt-5 pb-4 sm:px-6">
                            <SheetTitle className="text-xl tracking-tight">
                                {editor.kind === "duplicate"
                                    ? "Duplicar entrada"
                                    : editor.kind === "create"
                                      ? "Agregar entrada"
                                      : canEdit
                                        ? "Editar entrada"
                                        : "Ver entrada"}
                            </SheetTitle>
                            <SheetDescription className="wrap-anywhere">
                                {editor.kind === "duplicate"
                                    ? "Revisa la copia de «" +
                                      editor.ticket.name +
                                      "» antes de agregarla."
                                    : editor.kind === "create"
                                      ? "Define el nombre, el precio y el cupo de la nueva entrada."
                                      : editor.ticket.name}
                            </SheetDescription>
                        </SheetHeader>
                        <TicketTypeEditor
                            mode={editor}
                            readOnly={!canEdit}
                            capacityOnly={canEdit && !canCreate}
                            pending={pending}
                            toastId={toastId}
                            onSave={save}
                            onClose={close}
                        />
                    </SheetContent>
                )}
            </Sheet>

            <AlertDialog
                open={Boolean(confirmation)}
                onOpenChange={(open) => {
                    if (!open) close();
                }}
            >
                {confirmation && (
                    <AlertDialogContent onCloseAutoFocus={restoreFocus}>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                {isDeletion ? "Eliminar entrada" : "Desactivar entrada"}
                            </AlertDialogTitle>
                            <AlertDialogDescription className="wrap-anywhere">
                                {isDeletion
                                    ? "Se eliminará «" +
                                      confirmation.ticket.name +
                                      "» si no tiene compromisos."
                                    : "«" +
                                      confirmation.ticket.name +
                                      "» dejará de estar a la venta. La desactivación es definitiva."}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
                            <Button
                                disabled={pending}
                                onClick={() =>
                                    execute(
                                        {
                                            kind: isDeletion
                                                ? "delete-ticket"
                                                : "deactivate-ticket",
                                            id: confirmation.ticket.id,
                                        },
                                        isDeletion
                                            ? "Eliminaste la entrada."
                                            : "Desactivaste la entrada."
                                    )
                                }
                            >
                                {pending && <Spinner aria-hidden="true" />}
                                {pending ? "Procesando…" : isDeletion ? "Eliminar" : "Desactivar"}
                            </Button>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                )}
            </AlertDialog>
        </section>
    );
}
