import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import {
    eventResponseDtoSchema,
    eventPageDtoSchema,
} from "../src/features/events/schemas/event-api.schemas.ts";
import { organizerReviewDtoSchema } from "../src/features/organizer/schemas/organizer-api.schemas.ts";
import {
    configurationEditable,
    formFieldsSchema,
    ticketInputSchema,
    answersPageSchema,
} from "../src/features/events/schemas/workflow.schemas.ts";
import { publicEventSchema } from "../src/features/events/schemas/public-event.schemas.ts";
import {
    toEventCreateRequestDto,
    toEventUpdateRequestDto,
} from "../src/features/events/mappers/event-request.mapper.ts";
import { toPeruDateTimeInput } from "../src/features/events/lib/event-date-time.ts";
import {
    eventDraftCreateSchema,
    eventDraftUpdateSchema,
} from "../src/features/events/schemas/event.schemas.ts";

const draft = {
    id: 1,
    slug: "qa-event",
    title: "QA event",
    description: null,
    bannerUrl: null,
    status: "DRAFT",
    startsAt: null,
    endsAt: null,
    timezone: null,
    venueName: null,
    address: null,
    cityId: null,
    latitude: null,
    longitude: null,
    salesOpenAt: null,
    salesCloseAt: null,
    reviewStatus: "NOT_SUBMITTED",
    reviewReason: null,
    editable: true,
    firstPublishedAt: null,
    deletedAt: null,
    cancelledAt: null,
    cancellationReason: null,
    situation: "UNSCHEDULED",
    salesEnabled: false,
    contentVersion: 0,
    salesPaused: false,
};
const ticket = {
    name: "General",
    description: "",
    priceCents: 2550,
    quantityTotal: 100,
    maxPerOrder: 2,
};
const question = {
    key: "preference",
    label: "Preferencia",
    type: "select",
    required: false,
    options: ["Taller", "Charla"],
};
test("draft updates omit absent dates, banner and unconfirmed default coordinates", () => {
    const values = eventDraftUpdateSchema.parse({
        title: "Nuevo título",
        description: "",
        bannerUrl: "",
        startsAt: "",
        endsAt: "",
        venueName: "",
        address: "",
        cityId: 1,
        latitude: -12,
        longitude: -77,
        locationConfirmed: false,
        salesOpenAt: "",
        salesCloseAt: "",
    });
    assert.deepEqual(toEventUpdateRequestDto(values, draft), { title: "Nuevo título" });
});
test("draft creation saves partial data without inserting default location or blank dates", () => {
    const values = {
        title: "Mi evento",
        description: "",
        bannerUrl: "",
        startsAt: "",
        endsAt: "",
        venueName: "",
        address: "",
        cityId: 1,
        latitude: -12,
        longitude: -77,
        locationConfirmed: false,
        salesOpenAt: "",
        salesCloseAt: "",
    };
    assert.deepEqual(toEventCreateRequestDto(eventDraftCreateSchema.parse(values)), {
        title: "Mi evento",
        visibility: "PUBLIC",
    });
    assert.deepEqual(
        toEventCreateRequestDto(
            eventDraftCreateSchema.parse({
                ...values,
                description: "En preparación",
                categorySlug: "festivales",
                startsAt: "2099-12-15T21:00",
                venueName: "Patio",
                cityId: 2,
            })
        ),
        {
            title: "Mi evento",
            visibility: "PUBLIC",
            categorySlug: "festivales",
            description: "En preparación",
            startsAt: "2099-12-15T21:00:00-05:00",
            timezone: "America/Lima",
            venueName: "Patio",
            cityId: 2,
        }
    );
    assert.equal(
        eventDraftCreateSchema.safeParse({ ...values, startsAt: "fecha inválida" }).success,
        false
    );
});
test("minimal draft accepts nullable content and preserves backend workflow fields", () => {
    assert.equal(eventResponseDtoSchema.parse(draft).description, null);
    assert.equal(eventResponseDtoSchema.parse(draft).contentVersion, 0);
    assert.equal(toPeruDateTimeInput(null), "");
});
test("Spring VIA_DTO pagination is flattened without inventing totals", () => {
    const page = eventPageDtoSchema.parse({
        content: [draft],
        page: { size: 12, number: 0, totalElements: 1, totalPages: 1 },
    });
    assert.equal(page.first, true);
    assert.equal(page.last, true);
    assert.equal(page.totalElements, 1);
});
test("only never-published editable drafts allow initial configuration", () => {
    assert.equal(configurationEditable(draft), true);
    assert.equal(configurationEditable({ ...draft, reviewStatus: "PENDING" }), true);
    assert.equal(
        configurationEditable({ ...draft, editable: false, reviewStatus: "IN_REVIEW" }),
        false
    );
    assert.equal(
        configurationEditable({ ...draft, firstPublishedAt: "2026-01-01T00:00:00Z" }),
        false
    );
});
test("new fields are required; an old API must not silently enable editing", () => {
    const old = { ...draft };
    Reflect.deleteProperty(old, "editable");
    assert.equal(eventResponseDtoSchema.safeParse(old).success, false);
});
test("identity review parses proposal separately from approved profile", () => {
    const review = organizerReviewDtoSchema.parse({
        status: "PENDING",
        reason: null,
        nextUpdateAllowedAt: null,
        canSubmit: false,
        proposedIdentity: {
            legalName: "QA",
            displayName: "Proposed",
            dni: "00000001",
            ruc: null,
            birthDate: "1990-01-01",
            contactPhone: "+51900000000",
            organizerLegalVersion: "mvp-1",
        },
    });
    assert.equal(review.proposedIdentity.displayName, "Proposed");
    assert.equal(review.canSubmit, false);
    assert.equal(review.canEditIdentity, false);
    assert.equal(
        organizerReviewDtoSchema.parse({ ...review, status: "APPROVED", canEditIdentity: true })
            .canEditIdentity,
        true
    );
});
test("ticket price remains integer cents and respects API limits", () => {
    assert.equal(ticketInputSchema.parse(ticket).priceCents, 2550);
    for (const invalid of [
        { priceCents: 25.5 },
        { priceCents: 100001 },
        { quantityTotal: 5001 },
        { maxPerOrder: 11 },
    ])
        assert.equal(ticketInputSchema.safeParse({ ...ticket, ...invalid }).success, false);
});
test("ticket sale windows use explicit offsets and exclusive close", () => {
    const start = "2099-01-01T10:00:00-05:00";
    assert.equal(
        ticketInputSchema.safeParse({ ...ticket, salesStartAt: start, salesEndAt: start }).success,
        false
    );
});
test("questions permit zero to five, not a complex builder", () => {
    assert.equal(formFieldsSchema.parse([]).length, 0);
    assert.equal(
        formFieldsSchema.safeParse(
            Array.from({ length: 6 }, (_, i) => ({ ...question, key: `q${i}` }))
        ).success,
        false
    );
    assert.equal(formFieldsSchema.safeParse([{ ...question, type: "file" }]).success, false);
});
test("question keys and options must be unique; selections require options", () => {
    assert.equal(formFieldsSchema.safeParse([question, question]).success, false);
    assert.equal(formFieldsSchema.safeParse([{ ...question, options: [] }]).success, false);
    assert.equal(
        formFieldsSchema.safeParse([{ ...question, options: ["Taller", "Taller"] }]).success,
        false
    );
});
test("numeric limits belong only to numbers and must be ordered", () => {
    assert.equal(
        formFieldsSchema.safeParse([
            {
                key: "age",
                label: "Valor",
                type: "number",
                required: false,
                minValue: 10,
                maxValue: 5,
            },
        ]).success,
        false
    );
    assert.equal(formFieldsSchema.safeParse([{ ...question, minValue: 1 }]).success, false);
});
test("public update pause masks old content even if a response accidentally contains it", () => {
    const event = publicEventSchema.parse({
        slug: "qa-event",
        title: "QA",
        bannerUrl: null,
        description: "OLD PRIVATE CONTENT",
        startDate: "2099-01-01T10:00:00Z",
        endDate: "2099-01-01T12:00:00Z",
        location: "OLD LOCATION",
        publicationStatus: "PUBLISHED",
        situation: "UPCOMING",
        salesEnabled: false,
        salesBlockReason: "EVENT_UPDATE_PENDING",
        cancellationReason: null,
        organizerDisplayName: "QA",
        organizerVerified: true,
        availability: "UNAVAILABLE",
        ticketTypes: [],
    });
    assert.equal(event.description, null);
    assert.equal(event.startDate, null);
    assert.equal(event.location, null);
});
test("response schemas discard identity/contact not in the approved form contract", () => {
    const page = answersPageSchema.parse({
        content: [
            {
                orderNumber: "QA-1",
                orderStatus: "PAID",
                schemaId: 1,
                schemaVersion: 1,
                questions: [],
                answers: {},
                submittedAt: "2026-01-01T00:00:00Z",
                buyerDni: "00000001",
                buyerEmail: "private@example.test",
            },
        ],
        page: 0,
        size: 20,
        totalElements: 1,
        totalPages: 1,
    });
    assert.equal("buyerDni" in page.content[0], false);
    assert.equal("buyerEmail" in page.content[0], false);
});
test("unchanged Lima instants are not proposed as date changes", () => {
    const current = {
        ...draft,
        startsAt: "2099-01-01T15:00:00Z",
        endsAt: "2099-01-01T17:00:00Z",
        description: "QA",
        bannerUrl: "https://res.cloudinary.com/meevent/image/upload/test.png",
        timezone: "America/Lima",
        venueName: "Venue",
        address: "Address",
        cityId: 1,
        latitude: -12,
        longitude: -77,
    };
    const changes = toEventUpdateRequestDto(
        {
            title: current.title,
            description: "New description",
            bannerUrl: current.bannerUrl,
            startsAt: "2099-01-01T10:00",
            endsAt: "2099-01-01T12:00",
            venueName: "Venue",
            address: "Address",
            cityId: 1,
            latitude: -12,
            longitude: -77,
            locationConfirmed: true,
            salesOpenAt: "",
            salesCloseAt: "",
        },
        current
    );
    assert.deepEqual(changes, { description: "New description" });
});
test("public page links to registration without initiating payments on render", () => {
    const source = readFileSync(
        new URL("../src/features/events/components/public-event-view.tsx", import.meta.url),
        "utf8"
    );
    assert.match(source, /\/inscripcion/);
    assert.doesNotMatch(source, /payments\/init|formToken|createOrder/);
});
