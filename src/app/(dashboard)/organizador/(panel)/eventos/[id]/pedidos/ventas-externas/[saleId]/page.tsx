import { notFound, redirect } from "next/navigation";
import { admissionsApi } from "@/features/admissions/server/admissions-api.server";
import { loadJourney, requireJourneySession } from "@/features/admissions/server/access.server";
import { numberId } from "@/features/admissions/lib/view";
import { assistedOrderHref } from "@/features/organizer/lib/order-detail-path";
import { BackendApiError } from "@/shared/services/backend-client.server";

export default async function AssistedSaleRedirect({
    params,
}: {
    params: Promise<{ id: string; saleId: string }>;
}) {
    const route = await params;
    const eventId = numberId(route.id);
    const saleId = numberId(route.saleId);
    if (!eventId || !saleId) notFound();

    const path = `/organizador/eventos/${eventId}/pedidos/ventas-externas/${saleId}`;
    const { accessToken } = await requireJourneySession(path);
    const sale = await loadJourney(path, () =>
        admissionsApi.sale(accessToken, eventId, saleId)
    ).catch((error: unknown) => {
        if (error instanceof BackendApiError && error.status === 404) notFound();
        throw error;
    });
    redirect(assistedOrderHref(eventId, sale.orderNumber, saleId));
}
