import { getSession } from "@/features/auth/session.server";
import { organizerOrderStatus } from "@/features/admissions/contracts";
import { displayDownload, type Download } from "@/features/admissions/server/downloads.server";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ segments: string[] }> }
) {
    const session = await getSession();
    if (!session) return new Response("Inicia sesión para descargar el archivo.", { status: 401 });
    if (session.role !== "ORGANIZER") return new Response("Acceso restringido.", { status: 403 });
    const { segments } = await params;
    const [scope, key, section, saleId, ticketId] = segments;
    const number = /^\d{1,15}$/;
    const url = new URL(request.url);
    let download: Download | undefined;
    if (scope === "orders" && segments.length === 2 && /^[\w-]{1,80}$/.test(key)) {
        download = {
            endpoint: `/organizer/orders/${key}/tickets.pdf`,
            mime: "application/pdf",
            filename: `entradas-${key}.pdf`,
        };
    }
    if (
        scope === "events" &&
        number.test(key) &&
        section === "assisted" &&
        segments.length === 5 &&
        number.test(saleId) &&
        number.test(ticketId)
    ) {
        download = {
            endpoint: `/organizer/events/${key}/assisted-sales/${saleId}/tickets/${ticketId}/qr`,
            mime: "image/png",
            filename: `entrada-${ticketId}.png`,
        };
    }
    if (scope === "events" && number.test(key) && section === "orders" && segments.length === 3) {
        const status = url.searchParams.get("status");
        if (status && !organizerOrderStatus.safeParse(status).success)
            return new Response("Elige un estado de pedido válido.", { status: 400 });
        const query = status ? `?${new URLSearchParams({ status })}` : "";
        download = {
            endpoint: `/organizer/events/${key}/orders.csv${query}`,
            mime: "text/csv",
            filename: `ordenes-evento-${key}.csv`,
        };
    }
    if (scope === "results" && segments.length === 1) {
        const from = url.searchParams.get("from") ?? "";
        const to = url.searchParams.get("to") ?? "";
        const month = /^\d{4}-(?:0[1-9]|1[0-2])$/;
        if (month.test(from) && month.test(to))
            download = {
                endpoint: `/organizer/results.csv?${new URLSearchParams({ from, to })}`,
                mime: "text/csv",
                filename: `resultados-${from}-${to}.csv`,
            };
    }
    if (!download) return new Response("Descarga no disponible.", { status: 404 });
    return displayDownload(download, session.accessToken);
}
