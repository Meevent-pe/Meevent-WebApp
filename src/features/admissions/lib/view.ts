export function numberId(value: string | number | undefined) {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function pageNumber(value?: string) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= 0 && number <= 100_000 ? number : 0;
}

export const soles = (cents: number) =>
    new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(cents / 100);

export function displayDate(
    value: string,
    timezone = "America/Lima",
    format: "standard" | "compact" = "standard"
) {
    const timestamp = new Date(value);
    const local = !/(?:Z|[+-]\d{2}:\d{2})$/.test(value);
    return Number.isNaN(timestamp.valueOf()) || local
        ? value.replace("T", " ").slice(0, 16)
        : timestamp.toLocaleString("es-PE", {
              timeZone: timezone,
              dateStyle: format === "compact" ? "short" : "medium",
              timeStyle: "short",
              hourCycle: format === "compact" ? "h23" : undefined,
          });
}

export function amountInCents(value: string) {
    const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(value.trim());
    if (!match) return null;
    return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

export function checkInWindow(startsAt: string, endsAt: string, now = Date.now()) {
    const hour = 60 * 60 * 1000;
    const opensAt = Date.parse(startsAt) - hour;
    const closesAt = Date.parse(endsAt) + hour;
    if (!Number.isFinite(opensAt) || !Number.isFinite(closesAt)) return null;
    return { opensAt, closesAt, closed: now >= closesAt, open: now >= opensAt && now < closesAt };
}
