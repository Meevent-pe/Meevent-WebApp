"use server";

import { getSession } from "@/features/auth/session.server";
import { admissionsApi } from "@/features/admissions/server/admissions-api.server";
import { numberId } from "@/features/admissions/lib/view";
import type { Sale } from "@/features/admissions/contracts";

const limaDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Lima", dateStyle: "short" });

export async function readExternalRevenue(eventId: number) {
    const session = await getSession();
    if (!numberId(eventId) || session?.role !== "ORGANIZER") return null;

    const { accessToken } = session;
    const byType = new Map<number, number>();
    const byDay = new Map<string, number>();
    const seen = new Set<number>();
    function add(sales: Sale[]) {
        for (const sale of sales) {
            if (seen.has(sale.id)) continue;
            seen.add(sale.id);
            const day = limaDay.format(new Date(sale.recordedAt));
            byDay.set(day, (byDay.get(day) ?? 0) + sale.amountCents);
            byType.set(sale.ticketTypeId, (byType.get(sale.ticketTypeId) ?? 0) + sale.amountCents);
        }
    }

    try {
        const first = await admissionsApi.sales(accessToken, eventId, 0, 100);
        add(first.content);
        const batchSize = 4;
        for (let page = 1; page < first.page.totalPages; page += batchSize) {
            const batch = await Promise.all(
                Array.from(
                    { length: Math.min(batchSize, first.page.totalPages - page) },
                    (_, index) => admissionsApi.sales(accessToken, eventId, page + index, 100)
                )
            );
            for (const result of batch) add(result.content);
        }

        return {
            byType: [...byType.entries()].sort((left, right) => right[1] - left[1]),
            byDay: [...byDay.entries()].sort(([left], [right]) => right.localeCompare(left)),
        };
    } catch {
        return null;
    }
}
