"use client";

import { Download, History, Mail, ScanLine, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { DownloadLink } from "./download-link";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/shared/components/ui/sheet";
import { Spinner } from "@/shared/components/ui/spinner";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/shared/components/ui/tooltip";
import { cn } from "@/shared/lib/utils";
import {
    useAuthEmailCooldown,
    formatAuthEmailCooldown,
} from "@/features/auth/hooks/use-auth-email-cooldown";
import { resendOrder } from "../actions/admissions.actions";
import type { AdmissionAction } from "../contracts";
import { CorrectAdmission } from "./door-operations";

const actionStyle = "size-9 p-0 text-neutral-700 hover:bg-neutral-100 hover:text-meevent-ink";
const actionLinkStyle = cn(buttonVariants({ variant: "ghost", size: "sm" }), actionStyle);

function ActionHint({ label, children }: { label: string; children: ReactNode }) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>{children}</TooltipTrigger>
            <TooltipContent sideOffset={5}>{label}</TooltipContent>
        </Tooltip>
    );
}

export function useOrderResend(order: string) {
    const busy = useRef(false);
    const [pending, setPending] = useState(false);
    const { isCoolingDown, secondsRemaining, startCooldown } = useAuthEmailCooldown();
    async function resend() {
        if (busy.current || isCoolingDown) return;
        busy.current = true;
        setPending(true);
        try {
            const result = await resendOrder(order);
            if (result.error) toast.error(result.error);
            else toast.success("Entradas reenviadas al correo del pedido.");
            const wait = result.retryAfterSeconds ?? (!result.error ? 60 : undefined);
            if (wait) startCooldown(wait);
        } catch {
            toast.error("No se pudo reenviar las entradas. Vuelve a intentarlo.");
        } finally {
            busy.current = false;
            setPending(false);
        }
    }
    const resendLabel = pending
        ? "Reenviando…"
        : isCoolingDown
          ? `Reintenta en ${formatAuthEmailCooldown(secondsRemaining)}`
          : "Reenviar entradas";

    return { pending, isCoolingDown, resend, resendLabel };
}

export function OrderDeliveryActions({
    order,
    downloadable,
    canResend,
    resendState: { pending, isCoolingDown, resend, resendLabel },
}: {
    order: string;
    downloadable: boolean;
    canResend: boolean;
    resendState: ReturnType<typeof useOrderResend>;
}) {
    return (
        <div className="flex flex-wrap gap-2.5">
            {canResend && (
                <Button
                    size="lg"
                    variant={downloadable ? "outline" : "default"}
                    className={cn(
                        "flex-1 basis-36 px-3 aria-disabled:opacity-50",
                        downloadable && "text-meevent-ink border-rose-200 bg-white hover:bg-rose-50"
                    )}
                    aria-label={`Reenviar entradas del pedido ${order}`}
                    aria-disabled={pending || isCoolingDown}
                    aria-busy={pending}
                    onClick={() => void resend()}
                >
                    {pending ? (
                        <Spinner aria-hidden="true" />
                    ) : (
                        <Mail className="size-4" aria-hidden="true" />
                    )}
                    {resendLabel}
                </Button>
            )}
            {downloadable && (
                <DownloadLink
                    className={cn(buttonVariants({ size: "lg" }), "flex-1 basis-36 px-3")}
                    aria-label={`Descargar PDF del pedido ${order}`}
                    href={`/api/organizer/downloads/orders/${encodeURIComponent(order)}`}
                >
                    <Download className="size-4" aria-hidden="true" />
                    Descargar PDF
                </DownloadLink>
            )}
        </div>
    );
}

export function AdmissionRowActions({
    history,
    eventId,
    ticketId,
    attendee,
    action,
}: {
    history: string;
    eventId: number;
    ticketId: number;
    attendee: string;
    action?: AdmissionAction;
}) {
    const [open, setOpen] = useState(false);
    const label = action === "REVERT" ? "Revertir ingreso" : "Registrar ingreso";
    const Icon = action === "REVERT" ? Undo2 : ScanLine;
    return (
        <TooltipProvider delayDuration={150}>
            <Sheet open={open} onOpenChange={setOpen}>
                <div className="inline-flex items-center gap-1">
                    {action && (
                        <ActionHint label={label}>
                            <SheetTrigger asChild>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className={actionStyle}
                                    aria-label={`${label} de la entrada ${ticketId}`}
                                >
                                    <Icon className="size-4" aria-hidden="true" />
                                </Button>
                            </SheetTrigger>
                        </ActionHint>
                    )}
                    <ActionHint label="Historial de correcciones">
                        <Link
                            href={history}
                            className={actionLinkStyle}
                            aria-label={`Historial de correcciones de la entrada ${ticketId}`}
                        >
                            <History className="size-4" aria-hidden="true" />
                        </Link>
                    </ActionHint>
                </div>
                {action && (
                    <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
                        <SheetHeader>
                            <SheetTitle>{label}</SheetTitle>
                            <SheetDescription>
                                {attendee} · Entrada #{ticketId}
                            </SheetDescription>
                        </SheetHeader>
                        <div className="px-4">
                            <CorrectAdmission
                                eventId={eventId}
                                ticketId={ticketId}
                                action={action}
                                onSuccess={() => setOpen(false)}
                            />
                        </div>
                    </SheetContent>
                )}
            </Sheet>
        </TooltipProvider>
    );
}
