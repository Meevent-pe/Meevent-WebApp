export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED" | "CLOSED";
export type ReviewStatus =
    | "NOT_SUBMITTED"
    | "PENDING"
    | "IN_REVIEW"
    | "APPROVED"
    | "REJECTED"
    | "REVOKED";

export interface EventCreateRequestDto {
    title: string;
    categorySlug?: string;
    visibility?: "PUBLIC" | "UNLISTED" | "INVITE_ONLY";
    adultsOnly?: boolean;
    description?: string | null;
    bannerUrl?: string;
    squareImageUrl?: string;
    startsAt?: string;
    endsAt?: string;
    timezone?: "America/Lima";
    venueName?: string;
    address?: string;
    cityId?: number;
    latitude?: number;
    longitude?: number;
    salesOpenAt?: string;
    salesCloseAt?: string;
}

export interface EventUpdateRequestDto {
    categorySlug?: string;
    removeSquareImage?: boolean;
    title?: string;
    adultsOnly?: boolean;
    description?: string;
    bannerUrl?: string;
    squareImageUrl?: string;
    startsAt?: string;
    endsAt?: string;
    timezone?: "America/Lima";
    venueName?: string;
    address?: string;
    cityId?: number;
    latitude?: number;
    longitude?: number;
    salesOpenAt?: string;
    salesCloseAt?: string;
}

export interface EventResponseDto {
    id: number;
    categorySlug?: string | null;
    adultsOnly?: boolean;
    slug: string;
    title: string;
    description: string | null;
    bannerUrl: string | null;
    squareImageUrl?: string | null;
    status: EventStatus;
    startsAt: string | null;
    endsAt: string | null;
    timezone: string | null;
    venueName: string | null;
    address: string | null;
    cityId: number | null;
    latitude: number | null;
    longitude: number | null;
    salesOpenAt: string | null;
    salesCloseAt: string | null;
    reviewStatus: ReviewStatus;
    reviewReason: string | null;
    editable: boolean;
    firstPublishedAt: string | null;
    deletedAt: string | null;
    cancelledAt: string | null;
    cancellationReason: string | null;
    situation: string;
    salesEnabled: boolean;
    contentVersion: number;
    salesPaused: boolean;
}

export interface EventPageDto {
    content: EventResponseDto[];
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
    first: boolean;
    last: boolean;
}
