import type { EventFormValues } from "@/features/events/schemas/event.schemas";
import type {
    EventCreateRequestDto,
    EventResponseDto,
    EventUpdateRequestDto,
} from "@/features/events/types/event-api.types";

function toPeruOffsetDateTime(value: string) {
    return `${value.length === 16 ? `${value}:00` : value}-05:00`;
}

function normalizeCoordinate(value: number) {
    return Number(value.toFixed(7));
}

function representsSameInstant(localValue: string, apiValue: string | null) {
    if (!localValue || !apiValue) {
        return localValue === "" && apiValue === null;
    }

    return new Date(toPeruOffsetDateTime(localValue)).getTime() === new Date(apiValue).getTime();
}

export function toEventCreateRequestDto(values: EventFormValues): EventCreateRequestDto {
    const description = values.description.trim();
    const venueName = values.venueName.trim();
    const address = values.address.trim();
    return {
        title: values.title.trim(),
        visibility: "PUBLIC",
        ...(values.categorySlug ? { categorySlug: values.categorySlug } : {}),
        ...(values.adultsOnly ? { adultsOnly: true } : {}),
        ...(description ? { description } : {}),
        ...(values.bannerUrl ? { bannerUrl: values.bannerUrl } : {}),
        ...(values.squareImageUrl ? { squareImageUrl: values.squareImageUrl } : {}),
        ...(values.startsAt ? { startsAt: toPeruOffsetDateTime(values.startsAt) } : {}),
        ...(values.endsAt ? { endsAt: toPeruOffsetDateTime(values.endsAt) } : {}),
        ...(values.startsAt || values.endsAt || values.salesOpenAt || values.salesCloseAt
            ? { timezone: "America/Lima" }
            : {}),
        ...(venueName ? { venueName } : {}),
        ...(address ? { address } : {}),
        ...(venueName || address || values.locationConfirmed ? { cityId: values.cityId } : {}),
        ...(values.locationConfirmed
            ? {
                  latitude: normalizeCoordinate(values.latitude),
                  longitude: normalizeCoordinate(values.longitude),
              }
            : {}),
        ...(values.salesOpenAt ? { salesOpenAt: toPeruOffsetDateTime(values.salesOpenAt) } : {}),
        ...(values.salesCloseAt ? { salesCloseAt: toPeruOffsetDateTime(values.salesCloseAt) } : {}),
    };
}

export function toEventUpdateRequestDto(
    values: EventFormValues,
    current: EventResponseDto
): EventUpdateRequestDto {
    const payload: EventUpdateRequestDto = {};
    const title = values.title.trim();
    const description = values.description.trim();
    const venueName = values.venueName.trim();
    const address = values.address.trim();
    const latitude = normalizeCoordinate(values.latitude);
    const longitude = normalizeCoordinate(values.longitude);

    if (title !== current.title) payload.title = title;
    if (values.categorySlug && values.categorySlug !== current.categorySlug)
        payload.categorySlug = values.categorySlug;
    if (values.adultsOnly !== undefined && values.adultsOnly !== (current.adultsOnly ?? false))
        payload.adultsOnly = values.adultsOnly;
    if (description !== (current.description ?? "")) payload.description = description;
    if (values.bannerUrl && values.bannerUrl !== current.bannerUrl)
        payload.bannerUrl = values.bannerUrl;
    if (values.squareImageUrl && values.squareImageUrl !== current.squareImageUrl)
        payload.squareImageUrl = values.squareImageUrl;
    if (values.squareImageUrl === "" && current.squareImageUrl) payload.removeSquareImage = true;
    if (values.startsAt && !representsSameInstant(values.startsAt, current.startsAt)) {
        payload.startsAt = toPeruOffsetDateTime(values.startsAt);
    }
    if (values.endsAt && !representsSameInstant(values.endsAt, current.endsAt)) {
        payload.endsAt = toPeruOffsetDateTime(values.endsAt);
    }
    if ((values.startsAt || values.endsAt) && current.timezone !== "America/Lima")
        payload.timezone = "America/Lima";
    if (venueName && venueName !== current.venueName) payload.venueName = venueName;
    if (address && address !== current.address) payload.address = address;
    if (values.locationConfirmed) {
        if (values.cityId !== current.cityId) payload.cityId = values.cityId;
        if (latitude !== current.latitude) payload.latitude = latitude;
        if (longitude !== current.longitude) payload.longitude = longitude;
    }
    if (values.salesOpenAt && !representsSameInstant(values.salesOpenAt, current.salesOpenAt)) {
        payload.salesOpenAt = toPeruOffsetDateTime(values.salesOpenAt);
    }
    if (values.salesCloseAt && !representsSameInstant(values.salesCloseAt, current.salesCloseAt)) {
        payload.salesCloseAt = toPeruOffsetDateTime(values.salesCloseAt);
    }

    return payload;
}
