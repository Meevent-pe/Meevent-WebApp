import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogCardSchema } from "../src/features/events/catalog/contracts.ts";
import {
    budgetCents,
    catalogHref,
    catalogQuerySchema,
} from "../src/features/events/catalog/query.ts";
import { eventReturnPath, journeyReturnPath } from "../src/features/auth/lib/auth-navigation.ts";

test("catalog links retain combined filters and reset pagination on a new selection", () => {
    const query = catalogQuerySchema.parse({
        q: " Jazz ",
        price: "FREE",
        cityId: "25",
        availability: "ON_SALE",
        page: "3",
    });
    assert.equal(catalogHref(query), "/?q=Jazz&cityId=25&price=FREE&availability=ON_SALE");
    assert.match(catalogHref(query, 4), /page=4$/);
    assert.equal(
        catalogQuerySchema.safeParse({ from: "2026-12-04", to: "2026-12-01" }).success,
        false
    );
});

test("catalog budgets retain zero and accept up to two decimal places in soles", () => {
    const query = catalogQuerySchema.parse({ minPrice: "10,50", maxPrice: "20.01", page: "2" });
    assert.equal(budgetCents(query.minPrice), 1050);
    assert.equal(budgetCents(query.maxPrice), 2001);
    assert.equal(catalogHref(query, 2), "/?minPrice=10%2C50&maxPrice=20.01&page=2");
    assert.equal(catalogHref(catalogQuerySchema.parse({ maxPrice: "0" })), "/?maxPrice=0");
    assert.equal(
        catalogQuerySchema.safeParse({ minPrice: "10,50", maxPrice: "10.49" }).success,
        false
    );
    assert.equal(catalogQuerySchema.safeParse({ minPrice: "1.001" }).success, false);
});

test("invitation return paths accept event and registration routes on this site", () => {
    assert.equal(
        eventReturnPath("/eventos/encuentro-1/inscripcion"),
        "/eventos/encuentro-1/inscripcion"
    );
    assert.equal(
        journeyReturnPath("/organizador/eventos/6/invitaciones"),
        "/organizador/eventos/6/invitaciones"
    );
    for (const value of [
        "//example.test/events/a",
        "/eventos/%2f",
        "/eventos/a/inscripcion/extra",
        "/eventos/a?next=/other",
    ])
        assert.equal(eventReturnPath(value), undefined);
});

test("event login preserves only a valid ticket selection on registration", () => {
    const path = "/eventos/encuentro-1/inscripcion";
    assert.equal(eventReturnPath(path + "?entradas=21:2,22:1"), path + "?entradas=21%3A2%2C22%3A1");
    for (const query of [
        "entradas=21:10,22:1",
        "entradas=21:1,21:2",
        "entradas=21:1&entradas=22:1",
        "entradas=21:2&next=https://example.test",
    ])
        assert.equal(eventReturnPath(path + "?" + query), undefined);
});

test("catalog cards preserve null sold-out prices", () => {
    const card = catalogCardSchema.parse({
        slug: "sold-out",
        title: "Evento",
        bannerUrl: null,
        startsAt: "2026-12-04T12:00:00Z",
        endsAt: null,
        timezone: "America/Lima",
        venueName: null,
        city: null,
        category: { slug: "musica", name: "Música" },
        organizerName: null,
        currency: "PEN",
        priceFromCents: null,
        availability: "SOLD_OUT",
    });
    assert.equal(card.priceFromCents, null);
    assert.equal(card.availability, "SOLD_OUT");
});
