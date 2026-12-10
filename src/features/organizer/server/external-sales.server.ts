import "server-only";

import { admissionsApi } from "@/features/admissions/server/admissions-api.server";

export async function* externalSalesPages(token: string, eventId: number) {
    const size = 100;
    const first = await admissionsApi.sales(token, eventId, 0, size);
    yield first.content;

    for (let page = 1; page < first.page.totalPages; page++) {
        yield (await admissionsApi.sales(token, eventId, page, size)).content;
    }
}

export async function readAssistedOrderSale(
    token: string,
    eventId: number,
    orderNumber: string,
    totalCents: number,
    saleId?: number
) {
    const checked = new Set<number>();
    if (saleId) {
        const sale = await admissionsApi.sale(token, eventId, saleId).catch(() => null);
        if (sale?.orderNumber === orderNumber) return sale;
        checked.add(saleId);
    }

    for await (const page of externalSalesPages(token, eventId)) {
        const candidates = page.filter(
            (sale) => sale.assisted && sale.amountCents === totalCents && !checked.has(sale.id)
        );
        for (let index = 0; index < candidates.length; index += 4) {
            const matches = await Promise.all(
                candidates.slice(index, index + 4).map(({ id }) => {
                    checked.add(id);
                    return admissionsApi.sale(token, eventId, id).catch(() => null);
                })
            );
            const sale = matches.find((entry) => entry?.orderNumber === orderNumber);
            if (sale) return sale;
        }
    }
    return null;
}
