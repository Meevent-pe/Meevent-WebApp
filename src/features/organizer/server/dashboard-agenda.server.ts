import "server-only";
import { eventApi } from "@/features/events/server/event-api.server";
import type { EventResponseDto } from "@/features/events/types/event-api.types";

const pageSize = 20;
const agendaSize = 3;
const checkInMargin = 60 * 60 * 1000;

async function findSchedulePage(token: string, field: "startsAt" | "endsAt", since: number) {
    const readPage = (page: number) =>
        eventApi.list(token, page, pageSize, "PUBLISHED", `${field},asc`);
    const firstPage = await readPage(0);
    const couldContainEligibleDates = (events: EventResponseDto[]) =>
        events.some((event) => !event[field] || Date.parse(event[field]) >= since);

    if (couldContainEligibleDates(firstPage.content) || firstPage.last) {
        return { page: firstPage, readPage };
    }

    // Published events have a start and an end. Null dates sort last.
    let match = null;
    let first = 1;
    let last = firstPage.totalPages - 1;
    while (first <= last) {
        const mid = Math.floor((first + last) / 2);
        const candidate = await readPage(mid);
        if (couldContainEligibleDates(candidate.content)) {
            match = candidate;
            last = mid - 1;
        } else {
            first = mid + 1;
        }
    }
    return { page: match, readPage };
}

export async function readDashboardAgenda(token: string, now: number) {
    const { page, readPage } = await findSchedulePage(token, "startsAt", now);
    if (!page) return [];
    const upcoming = (events: EventResponseDto[]) =>
        events.flatMap((event) =>
            event.startsAt && Date.parse(event.startsAt) >= now
                ? [{ ...event, startsAt: event.startsAt }]
                : []
        );
    const events = upcoming(page.content);
    if (!events.length) return [];
    if (events.length < agendaSize && !page.last) {
        events.push(...upcoming((await readPage(page.number + 1)).content));
    }
    return events.slice(0, agendaSize);
}

export async function readDashboardCheckIn(token: string, now: number) {
    // Check-in opens one hour before the start and closes one hour after the end.
    const opensBy = now + checkInMargin;
    const endsAfter = now - checkInMargin;
    const schedule = await findSchedulePage(token, "endsAt", endsAfter);
    let page = schedule.page;
    while (page) {
        const active = page.content.find(
            ({ startsAt, endsAt, reviewStatus }) =>
                reviewStatus === "APPROVED" &&
                startsAt &&
                endsAt &&
                Date.parse(startsAt) <= opensBy &&
                Date.parse(endsAt) > endsAfter
        );
        if (active || page.last) return active ?? null;
        page = await schedule.readPage(page.number + 1);
    }
    return null;
}
