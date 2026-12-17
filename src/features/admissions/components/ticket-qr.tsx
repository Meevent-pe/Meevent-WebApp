"use client";

import { QRCodeSVG } from "qrcode.react";

export function TicketQR({ code }: { code: string }) {
    return (
        <figure className="inline-flex rounded-xl border bg-white p-2">
            <QRCodeSVG value={code} size={184} marginSize={4} title="Código QR de la entrada" />
        </figure>
    );
}
