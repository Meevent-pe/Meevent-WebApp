export async function downloadTicketQr({
    href,
    eventTitle,
    eventDate,
    eventLocation,
    ticketTypeName,
    orderNumber,
    buyerName,
    position,
    total,
    ticketId,
}: {
    href: string;
    eventTitle: string;
    eventDate?: string;
    eventLocation?: string;
    ticketTypeName?: string;
    orderNumber: string;
    buyerName?: string | null;
    position: number;
    total: number;
    ticketId: number;
}) {
    const response = await fetch(href, { cache: "no-store" });
    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/png")) {
        throw new Error("QR unavailable");
    }
    const qr = await createImageBitmap(await response.blob());
    let logo: ImageBitmap | undefined;

    let image: Blob;
    try {
        const logoResponse = await fetch("/auth/meevent-brand.png");
        if (!logoResponse.ok) throw new Error("Logo unavailable");
        logo = await createImageBitmap(await logoResponse.blob());
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas unavailable");

        const bounds = getQrBounds(qr);
        const scale = Math.max(1, Math.round(480 / bounds.width));
        const qrWidth = bounds.width * scale;
        const qrHeight = bounds.height * scale;
        const width = Math.ceil(qrWidth / 0.68);
        const padding = 40;
        const textWidth = width - padding * 2;
        const titleFont = "750 40px system-ui";
        const buyerFont = "500 21px system-ui";
        const labelFont = "600 15px system-ui";
        const metadataFont = "400 19px system-ui";
        const titleLineHeight = 49;
        context.font = titleFont;
        const titleLines = wrapText(context, eventTitle, textWidth);
        context.font = buyerFont;
        const buyerLines = buyerName ? wrapText(context, `Comprador: ${buyerName}`, textWidth) : [];

        const columnGap = 24;
        const columnWidth = Math.floor((textWidth - columnGap) / 2);
        const metadataLineHeight = 24;
        const metadataValueOffset = 21;
        context.font = metadataFont;
        const dateLines = wrapText(context, eventDate || "No disponible", columnWidth);
        const typeLines = wrapText(context, ticketTypeName || "No disponible", columnWidth);
        const locationLines = wrapText(context, eventLocation || "No disponible", textWidth);

        const titleTop = 40;
        const headerDivider = titleTop + titleLines.length * titleLineHeight + 14;
        const metadataTop = headerDivider + 20;
        const locationTop =
            metadataTop +
            metadataValueOffset +
            Math.max(dateLines.length, typeLines.length) * metadataLineHeight +
            16;
        const metadataDivider =
            locationTop + metadataValueOffset + locationLines.length * metadataLineHeight + 16;
        const qrTop = metadataDivider + 64;
        const footerTop = qrTop + qrHeight + 64;
        const logoWidth = 146;
        const logoHeight = (logo.height * logoWidth) / logo.width;
        canvas.width = width;
        canvas.height = footerTop + 144 + buyerLines.length * 27 + Math.ceil(logoHeight);

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, canvas.height);
        context.fillStyle = "#a62446";
        context.fillRect(0, 0, width, 8);
        context.textBaseline = "top";

        context.fillStyle = "#171717";
        context.font = titleFont;
        titleLines.forEach((line, index) =>
            context.fillText(line, padding, titleTop + index * titleLineHeight, textWidth)
        );

        context.fillStyle = "#e5e5e5";
        context.fillRect(padding, headerDivider, textWidth, 1);
        context.fillRect(padding, metadataDivider, textWidth, 1);

        const fields = [
            {
                label: "Fecha y hora",
                lines: dateLines,
                x: padding,
                y: metadataTop,
                maxWidth: columnWidth,
            },
            {
                label: "Tipo de entrada",
                lines: typeLines,
                x: padding + columnWidth + columnGap,
                y: metadataTop,
                maxWidth: columnWidth,
            },
            {
                label: "Ubicación",
                lines: locationLines,
                x: padding,
                y: locationTop,
                maxWidth: textWidth,
            },
        ];
        for (const { label, lines, x, y, maxWidth } of fields) {
            context.font = labelFont;
            context.fillStyle = "#525252";
            context.fillText(label, x, y, maxWidth);
            context.font = metadataFont;
            context.fillStyle = "#171717";
            lines.forEach((line, index) =>
                context.fillText(
                    line,
                    x,
                    y + metadataValueOffset + index * metadataLineHeight,
                    maxWidth
                )
            );
        }

        // The white canvas supplies a quiet zone around the integer-scaled QR.
        context.imageSmoothingEnabled = false;
        context.drawImage(
            qr,
            bounds.x,
            bounds.y,
            bounds.width,
            bounds.height,
            Math.floor((width - qrWidth) / 2),
            qrTop,
            qrWidth,
            qrHeight
        );

        context.fillStyle = "#e5e5e5";
        context.fillRect(padding, footerTop, textWidth, 1);
        context.font = "500 17px system-ui";
        context.fillStyle = "#525252";
        context.fillText(`Pedido ${orderNumber}`, padding, footerTop + 20, textWidth);
        context.fillStyle = "#ededed";
        context.fillRect(padding, footerTop + 56, textWidth, 1);
        context.font = "700 24px system-ui";
        context.fillStyle = "#171717";
        context.fillText(`Ticket #${ticketId}`, padding, footerTop + 72, textWidth);
        context.font = buyerFont;
        buyerLines.forEach((line, index) =>
            context.fillText(line, padding, footerTop + 104 + index * 27, textWidth)
        );
        context.imageSmoothingEnabled = true;
        context.drawImage(
            logo,
            width - padding - logoWidth,
            canvas.height - 28 - logoHeight,
            logoWidth,
            logoHeight
        );

        image = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
                (blob) => (blob ? resolve(blob) : reject(new Error("PNG unavailable"))),
                "image/png"
            );
        });
    } finally {
        qr.close();
        logo?.close();
    }

    const url = URL.createObjectURL(image);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${orderNumber}-entrada-${String(position).padStart(2, "0")}-de-${String(total).padStart(2, "0")}.png`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function getQrBounds(qr: ImageBitmap) {
    const sample = document.createElement("canvas");
    sample.width = qr.width;
    sample.height = qr.height;
    const context = sample.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Canvas unavailable");
    context.drawImage(qr, 0, 0);
    const { data } = context.getImageData(0, 0, qr.width, qr.height);
    let left = qr.width;
    let right = -1;
    let top = qr.height;
    let bottom = -1;

    for (let y = 0; y < qr.height; y++) {
        for (let x = 0; x < qr.width; x++) {
            const index = (y * qr.width + x) * 4;
            if (data[index + 3] < 128 || data[index] >= 128) continue;
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
        }
    }
    if (right < left || bottom < top) throw new Error("QR unavailable");
    return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

function wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
    const lines: string[] = [];
    let line = "";
    for (const word of text.trim().split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (line && context.measureText(next).width > maxWidth) {
            lines.push(line);
            line = word;
        } else {
            line = next;
        }
    }
    if (line) lines.push(line);
    return lines;
}
