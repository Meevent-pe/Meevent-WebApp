"use client";

import {
    ArrowRight,
    ArrowUpRight,
    CalendarX2,
    CircleAlert,
    CircleCheck,
    EyeOff,
    Info,
    MessageCircle,
    PencilLine,
    Trash2,
    type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import {
    eventWorkflowAction,
    readEventLifecycleActivity,
    type EventWorkflowResult,
} from "@/features/events/actions/workflow.actions";
import { supportWhatsAppHref } from "@/features/organizer/lib/support-whatsapp";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogMedia,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/shared/components/ui/alert-dialog";
import { Button } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";
import { cn } from "@/shared/lib/utils";

const ticketNumber = new Intl.NumberFormat("es-PE");
type EventActivity = Awaited<ReturnType<typeof readEventLifecycleActivity>>;

function EventActionOption({
    icon: Icon,
    title,
    description,
    href,
    onClick,
}: {
    icon: LucideIcon;
    title: string;
    description: string;
    href: string;
    onClick: () => void;
}) {
    return (
        <a
            href={href}
            onClick={onClick}
            className="focus-visible:outline-meevent-ink flex items-start gap-3 rounded-lg border border-neutral-200 p-3 transition-colors hover:border-rose-200 hover:bg-rose-50/50 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
            <span className="text-meevent-ink grid size-9 shrink-0 place-items-center rounded-md bg-rose-50">
                <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-neutral-900">{title}</span>
                <span className="mt-0.5 block text-sm text-neutral-600">{description}</span>
            </span>
            <ArrowRight className="text-meevent-ink mt-1 size-4 shrink-0" aria-hidden="true" />
        </a>
    );
}

export function OrganizerEventActions({
    id,
    title,
    operation = "delete",
    compact = true,
    published = false,
    onOpenCancellation,
    disabled = false,
}: {
    id: number;
    title: string;
    operation?: "delete" | "unpublish";
    compact?: boolean;
    published?: boolean;
    onOpenCancellation?: () => void;
    disabled?: boolean;
}) {
    const router = useRouter();
    const busy = useRef(false);
    const activityRequest = useRef(0);
    const openedSection = useRef("");
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const [activity, setActivity] = useState<EventActivity>();
    const [result, setResult] = useState<EventWorkflowResult>();
    const deleting = operation === "delete";
    const label = deleting ? "Eliminar evento" : "Retirar publicación";
    const success = result?.success;
    const activityRows = activity
        ? [
              { label: "Reservas pendientes", value: activity.reservations },
              { label: "Compras e inscripciones web registradas", value: activity.purchases },
              { label: "Entradas de ventas externas", value: activity.externalTickets },
          ]
        : [];
    const hasBlockingActivity = activityRows.some(({ value }) => value > 0);
    const orderConflict = result?.code === "EVENT_HAS_ORDERS";
    const blocked = hasBlockingActivity || orderConflict;
    const canConfirm = Boolean(activity) && !blocked;
    const ticketCounts = result?.ticketCounts;
    const counts = ticketCounts
        ? [
              { label: "Entradas web de pago", value: ticketCounts.paidWeb },
              { label: "Inscripciones gratuitas", value: ticketCounts.freeWeb },
              { label: "Entradas de ventas externas", value: ticketCounts.external },
          ].filter(({ value }) => value > 0)
        : [];
    const ActionIcon = deleting ? Trash2 : EyeOff;
    const supportMessage = `Hola, equipo de Meevent. Necesito ayuda con la opción «${label}» para mi evento «${title}».`;
    const supportHref = supportWhatsAppHref(supportMessage);

    async function checkActivity() {
        const request = ++activityRequest.current;
        setActivity(undefined);
        const summary = await readEventLifecycleActivity(id).catch(() => null);
        if (activityRequest.current === request) setActivity(summary);
    }

    async function confirm() {
        if (disabled || busy.current || success || !canConfirm) return;
        busy.current = true;
        setPending(true);
        setResult(undefined);
        try {
            setResult(await eventWorkflowAction(id, { kind: operation }));
        } catch {
            setResult({
                success: false,
                message:
                    "No pudimos confirmar el resultado. Revisa el estado del evento antes de volver a intentarlo.",
            });
        } finally {
            busy.current = false;
            setPending(false);
        }
    }

    function changeOpen(next: boolean) {
        if (busy.current) return;
        setOpen(next);
        if (next) {
            openedSection.current = "";
            setResult(undefined);
            void checkActivity();
        } else {
            ++activityRequest.current;
            if (success) {
                if (result.redirectTo) router.replace(result.redirectTo);
                router.refresh();
            }
        }
    }

    return (
        <AlertDialog open={open} onOpenChange={changeOpen}>
            <AlertDialogTrigger asChild>
                <Button
                    variant="outline"
                    className={cn(
                        deleting && "text-red-700 hover:bg-red-50",
                        deleting && compact && "max-sm:w-10 max-sm:p-0"
                    )}
                    aria-label={label}
                    disabled={disabled}
                >
                    {deleting && <Trash2 className="size-4" aria-hidden="true" />}
                    <span className={deleting && compact ? "max-sm:sr-only" : undefined}>
                        {label}
                    </span>
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent
                className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 data-[size=default]:sm:max-w-xl"
                onCloseAutoFocus={(event) => {
                    const section = document.getElementById(openedSection.current);
                    const target = section?.querySelector<HTMLButtonElement>(
                        '[data-slot="accordion-trigger"]'
                    );
                    if (target) {
                        event.preventDefault();
                        target.focus({ preventScroll: true });
                    }
                }}
            >
                <div className="space-y-5 px-4 py-5 sm:px-6 sm:py-6">
                    <AlertDialogHeader className="flex flex-row items-start gap-3 text-left">
                        <AlertDialogMedia className="text-meevent-ink mb-0 size-10 shrink-0 rounded-lg bg-rose-50">
                            <ActionIcon className="size-5" aria-hidden="true" />
                        </AlertDialogMedia>
                        <div className="min-w-0 space-y-1">
                            <AlertDialogTitle className="text-xl tracking-tight">
                                {label}
                            </AlertDialogTitle>
                            <AlertDialogDescription className="wrap-anywhere">
                                {success
                                    ? title
                                    : deleting
                                      ? `«${title}» se quitará de Mis eventos de forma definitiva.`
                                      : `«${title}» volverá a borrador y su ficha dejará de estar disponible.`}
                            </AlertDialogDescription>
                        </div>
                    </AlertDialogHeader>
                    {success ? (
                        <div
                            role="status"
                            className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900"
                        >
                            <CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                            <div>
                                <p className="font-semibold">
                                    {deleting ? "Evento eliminado" : "Publicación retirada"}
                                </p>
                                <p className="mt-0.5">
                                    {deleting
                                        ? "El evento se quitó de Mis eventos."
                                        : "El evento ahora está en borrador."}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50/70 p-3.5 text-sm text-neutral-800">
                                <Info
                                    className="text-meevent-ink mt-0.5 size-5 shrink-0"
                                    aria-hidden="true"
                                />
                                <div>
                                    <p className="font-semibold text-neutral-950">
                                        Condición para continuar
                                    </p>
                                    <p className="mt-0.5">
                                        Solo es posible si el evento está{" "}
                                        <strong>
                                            sin reservas vigentes, compras registradas ni ventas
                                            externas
                                        </strong>
                                        .
                                    </p>
                                </div>
                            </div>
                            {blocked ? (
                                <div className="overflow-hidden rounded-lg border border-rose-200 text-sm">
                                    <div
                                        role="alert"
                                        className="flex items-start gap-3 bg-rose-50/70 p-3.5 text-red-900"
                                    >
                                        <CircleAlert
                                            className="mt-0.5 size-5 shrink-0"
                                            aria-hidden="true"
                                        />
                                        <div>
                                            <p className="font-semibold">
                                                {deleting
                                                    ? "No puedes eliminar el evento"
                                                    : "No puedes retirar la publicación"}
                                            </p>
                                            <p className="mt-0.5">
                                                El evento tiene actividad registrada.
                                            </p>
                                        </div>
                                    </div>
                                    {(hasBlockingActivity || counts.length > 0) && (
                                        <table className="w-full text-left">
                                            <caption className="sr-only">
                                                Actividad registrada del evento
                                            </caption>
                                            <tbody className="divide-y divide-neutral-100">
                                                {(hasBlockingActivity ? activityRows : counts).map(
                                                    ({ label, value }) => (
                                                        <tr key={label}>
                                                            <th
                                                                scope="row"
                                                                className="px-3.5 py-2 font-medium text-neutral-700"
                                                            >
                                                                {label}
                                                            </th>
                                                            <td className="px-3.5 py-2 text-right font-semibold tabular-nums">
                                                                {ticketNumber.format(value)}
                                                            </td>
                                                        </tr>
                                                    )
                                                )}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            ) : activity === undefined ? (
                                <p
                                    role="status"
                                    className="flex items-center gap-2 text-sm text-neutral-600"
                                >
                                    <Spinner aria-hidden="true" /> Comprobando la actividad del
                                    evento…
                                </p>
                            ) : activity === null ? (
                                <div
                                    role="alert"
                                    className="flex flex-wrap items-center justify-between gap-2 text-sm text-neutral-700"
                                >
                                    <p>No pudimos verificar la actividad del evento.</p>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => void checkActivity()}
                                    >
                                        Volver a comprobar
                                    </Button>
                                </div>
                            ) : result ? (
                                <div
                                    role="alert"
                                    className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50/70 p-3.5 text-sm text-red-900"
                                >
                                    <CircleAlert className="size-5 shrink-0" aria-hidden="true" />
                                    {result.message}
                                </div>
                            ) : (
                                <p
                                    role="status"
                                    className="flex items-center gap-2 text-sm text-emerald-800"
                                >
                                    <CircleCheck className="size-4 shrink-0" aria-hidden="true" />
                                    El evento cumple la condición.
                                </p>
                            )}
                            {published && !pending && (
                                <Accordion
                                    type="single"
                                    collapsible
                                    className="rounded-lg border border-neutral-200"
                                >
                                    <AccordionItem value="other-actions">
                                        <AccordionTrigger className="cursor-pointer px-3 py-2.5 font-semibold hover:bg-neutral-50 hover:no-underline">
                                            Otras acciones
                                        </AccordionTrigger>
                                        <AccordionContent className="space-y-2 px-3 pb-3">
                                            {onOpenCancellation && (
                                                <EventActionOption
                                                    icon={CalendarX2}
                                                    title="Cancelar el evento"
                                                    description="Indica el motivo para avisar a los asistentes y gestionar las devoluciones que correspondan."
                                                    href="#cancelar-evento"
                                                    onClick={() => {
                                                        openedSection.current = "cancelar-evento";
                                                        onOpenCancellation();
                                                        changeOpen(false);
                                                    }}
                                                />
                                            )}
                                            <EventActionOption
                                                icon={PencilLine}
                                                title="Editar información"
                                                description="Prepara o consulta una propuesta de cambio en Datos del evento."
                                                href="#datos"
                                                onClick={() => {
                                                    openedSection.current = "datos";
                                                    changeOpen(false);
                                                }}
                                            />
                                        </AccordionContent>
                                    </AccordionItem>
                                </Accordion>
                            )}
                            <div className="border-t border-neutral-200 pt-3">
                                <a
                                    href={supportHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-meevent-ink inline-flex items-center gap-2 rounded-md text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                                >
                                    <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                                    Contactar a Meevent por WhatsApp
                                    <ArrowUpRight
                                        className="size-3.5 shrink-0"
                                        aria-hidden="true"
                                    />
                                </a>
                                {published && blocked && !onOpenCancellation && (
                                    <p className="mt-1 pl-6 text-sm text-neutral-600">
                                        Si necesitas cancelar el evento, solicita ayuda por este
                                        canal.
                                    </p>
                                )}
                            </div>
                        </>
                    )}
                </div>
                <AlertDialogFooter className="border-t border-neutral-200 bg-neutral-50 px-4 py-3 sm:px-6">
                    <AlertDialogCancel variant={success ? "default" : "outline"} disabled={pending}>
                        {success ? (deleting ? "Ir a Mis eventos" : "Listo") : "Volver"}
                    </AlertDialogCancel>
                    {!success && (
                        <Button
                            disabled={pending || !canConfirm}
                            aria-busy={pending}
                            onClick={() => void confirm()}
                            className={deleting ? "bg-red-700 hover:bg-red-800" : undefined}
                        >
                            {pending && <Spinner aria-hidden="true" />}
                            {pending ? (deleting ? "Eliminando…" : "Retirando…") : label}
                        </Button>
                    )}
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
