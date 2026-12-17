"use client";

import { QrCode, X } from "lucide-react";
import { Dialog } from "radix-ui";

import { Button } from "@/shared/components/ui/button";
import { TicketQR } from "./ticket-qr";

export function TicketQRDialog({
    code,
    eventTitle,
    date,
    ticketType,
}: {
    code: string;
    eventTitle: string;
    date: string;
    ticketType: string;
}) {
    return (
        <Dialog.Root>
            <Dialog.Trigger asChild>
                <Button size="sm" className="bg-meevent-ink hover:bg-meevent-ink/90 h-10 shrink-0">
                    <QrCode className="size-4" aria-hidden="true" />
                    Ver QR <span className="sr-only">de {ticketType}</span>
                </Button>
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Overlay className="motion-safe:data-[state=open]:animate-in motion-safe:fade-in fixed inset-0 z-50 bg-[#25151e]/65" />
                <Dialog.Content className="motion-safe:data-[state=open]:animate-in motion-safe:fade-in fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-xl border border-[#ebdfe3] bg-white p-5 text-[#291820] shadow-2xl sm:p-6">
                    <Dialog.Close asChild>
                        <Button
                            variant="ghost"
                            className="absolute top-3 right-3 size-10 p-0"
                            aria-label="Cerrar código QR"
                        >
                            <X className="size-4" aria-hidden="true" />
                        </Button>
                    </Dialog.Close>
                    <div className="space-y-1 pr-10">
                        <Dialog.Title className="text-lg font-semibold wrap-anywhere">
                            {eventTitle}
                        </Dialog.Title>
                        <Dialog.Description className="text-sm text-neutral-600">
                            {date}
                        </Dialog.Description>
                    </div>
                    <div className="grid justify-items-center gap-3 rounded-lg bg-[#fcf3f6] p-4 text-center">
                        <TicketQR code={code} />
                        <p className="text-sm font-semibold wrap-anywhere">{ticketType}</p>
                    </div>
                    <p className="text-center text-sm text-neutral-600">
                        Muestra este código al ingresar al evento.
                    </p>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
