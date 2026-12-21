"use server";

import { getSession } from "@/features/auth/session.server";
import { accountRequest, eventPath } from "@/features/admissions/server/admissions-api.server";
import { numberId } from "@/features/admissions/lib/view";
import { z } from "zod";

const revenueSchema = z.object({
    byType: z.array(
        z.object({
            ticketTypeId: z.number().int().positive(),
            amountCents: z.number().int().nonnegative(),
        })
    ),
    byDay: z.array(z.object({ day: z.iso.date(), amountCents: z.number().int().nonnegative() })),
});

export async function readExternalRevenue(eventId: number) {
    const session = await getSession();
    if (!numberId(eventId) || session?.role !== "ORGANIZER") return null;

    try {
        const result = revenueSchema.parse(
            await accountRequest(session.accessToken, `${eventPath(eventId)}/door-sales/revenue`)
        );
        return {
            byType: result.byType.map(({ ticketTypeId, amountCents }): [number, number] => [
                ticketTypeId,
                amountCents,
            ]),
            byDay: result.byDay.map(({ day, amountCents }): [string, number] => [day, amountCents]),
        };
    } catch {
        return null;
    }
}
