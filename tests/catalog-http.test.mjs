import assert from "node:assert/strict";
import { test } from "node:test";
import { fixtureToken } from "./fixtures/workflow-api.mjs";

const base = process.env.WORKFLOW_PREVIEW_URL;
if (base && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base))
    throw new Error("Local fixture preview required");

function get(path, role, email) {
    const token = role ? fixtureToken(role, email) : null;
    return fetch(base + path, {
        redirect: "manual",
        headers: token
            ? { Cookie: `__Host-meevent_session=${token}; meevent_session=${token}` }
            : {},
    });
}

test(
    "search engines receive public event metadata and a public-only sitemap",
    { skip: !base },
    async () => {
        const response = await fetch(base + "/eventos/qa-published", {
            headers: { "User-Agent": "Googlebot" },
        });
        assert.equal(response.status, 200);
        const detail = await response.text();
        assert.match(detail, /<link rel="canonical" href="[^"]+\/eventos\/qa-published"/);
        assert.match(detail, /property="og:title" content="Publicado QA \| Meevent"/);
        const json = detail.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1];
        assert.ok(json);
        const event = JSON.parse(json);
        assert.equal(event["@type"], "Event");
        assert.equal(event.name, "Publicado QA");
        assert.ok(event.startDate);
        const sitemap = await get("/sitemap.xml");
        assert.equal(sitemap.status, 200);
        const xml = await sitemap.text();
        assert.match(xml, /\/eventos\/qa-published<\/loc>/);
        assert.doesNotMatch(xml, /qa-invited|qa-unlisted|qa-paused|qa-draft|\/organizador\//);

        const unlisted = await fetch(base + "/eventos/qa-unlisted", {
            headers: { "User-Agent": "Googlebot" },
        });
        assert.equal(unlisted.status, 200);
        const share = await unlisted.text();
        assert.ok(/property="og:title" content="Evento no listado QA \| Meevent"/.test(share));
        assert.ok(/name="robots" content="noindex, nofollow"/.test(share));
        assert.ok(!share.includes('<script type="application/ld+json">'));

        const retired = await get("/sobre");
        assert.equal(retired.status, 308);
        assert.equal(retired.headers.get("location"), "/");
        const legacyEvent = await get("/events/qa-published");
        assert.equal(legacyEvent.status, 308);
        assert.equal(legacyEvent.headers.get("location"), "/eventos/qa-published");
    }
);

test(
    "the home displays public cards, availability labels and combined filters",
    { skip: !base },
    async () => {
        const page = await get("/");
        assert.equal(page.status, 200);
        const html = await page.text();
        const heading = html.match(/<h1\b[^>]*>(.*?)<\/h1>/s)?.[1].replace(/<[^>]*>/g, "");
        assert.equal(heading, "Eventos en Meevent");
        assert.match(html, /Publicado QA/);
        assert.match(html, /Solo 18 años o más/);
        assert.match(html, /Concierto agotado QA/);
        assert.doesNotMatch(html, /Sesión reservada QA/);
        const soldOut = await get("/?category=musica&cityId=1&availability=SOLD_OUT");
        const filtered = await soldOut.text();
        assert.match(filtered, /Concierto agotado QA/);
        assert.doesNotMatch(filtered, /Publicado QA/);
        const soldOutEvent = await (await get("/eventos/qa-sold-out")).text();
        assert.match(soldOutEvent, /Agotado/);
        assert.doesNotMatch(soldOutEvent, /Reservar entradas/);
        const invalidDates = await (await get("/?from=2026-12-05&to=2026-12-04")).text();
        assert.ok(invalidDates.includes("La fecha final debe ser igual o posterior a la inicial."));
    }
);

test("the home promotion links to the appropriate organizer journey", { skip: !base }, async () => {
    const cases = [
        [undefined, "/registro?next=%2Forganizador%2Factivacion"],
        ["ATTENDEE", "/organizador/activacion"],
        ["ORGANIZER", "/organizador/eventos/nuevo"],
    ];
    for (const [role, destination] of cases) {
        const response = await get("/", role);
        assert.equal(response.status, 200);
        const html = await response.text();
        const promo = html.match(
            /<a\b[^>]*aria-label="Crea tu propio evento en Meevent[^"]*"[^>]*>/
        )?.[0];
        assert.ok(promo, role ?? "guest");
        assert.ok(promo.includes(`href="${destination}"`), promo);
        assert.match(html, /organizer-promotion\.[a-z0-9]+\.png/);
    }
});

test(
    "an invitation keeps private details and checkout scoped to the verified session",
    { skip: !base },
    async () => {
        const path = "/eventos/qa-invited";
        const anonymous = await get(path);
        assert.equal(anonymous.status, 404);
        const masked = await anonymous.text();
        assert.match(masked, /Evento no disponible/);
        assert.doesNotMatch(masked, /Sesión reservada QA/);
        assert.match(masked, /next=%2Feventos%2Fqa-invited/);
        assert.equal((await get(path, "ATTENDEE", "someone@example.test")).status, 404);
        const entitled = await get(path, "ATTENDEE", "invited@example.test");
        assert.equal(entitled.status, 200);
        const detail = await entitled.text();
        assert.match(detail, /Sesión reservada QA/);
        assert.match(detail, /noindex/);
        const register = await get(path + "/inscripcion", "ATTENDEE", "invited@example.test");
        assert.equal(register.status, 200);
        const checkout = await register.text();
        assert.match(checkout, /invited@example.test/);
        assert.match(checkout, /Correo de tu cuenta/);
        assert.match(checkout, /Valor requerido: 8/);
    }
);

test("organizers see invitations in the account panel", { skip: !base }, async () => {
    const owner = await get("/organizador/eventos/6", "ORGANIZER");
    const ownerHtml = await owner.text();
    assert.match(ownerHtml, /Gestionar invitaciones/);
    assert.match(ownerHtml, /Una vez publicado por invitación/);
    assert.doesNotMatch(ownerHtml, /Guardar visibilidad/);
    const invites = await get("/organizador/eventos/6/invitaciones", "ORGANIZER");
    assert.equal(invites.status, 200);
    const html = await invites.text();
    for (const text of ["Enviar invitación", "invited@example.test", "Revocar acceso"])
        assert.ok(html.includes(text), text);
    const table =
        html.match(/<table\b[^>]*aria-label="Invitaciones activas"[^>]*>[\s\S]*?<\/table>/)?.[0] ??
        "";
    assert.equal([...table.matchAll(/role="row"/g)].length, 11);
    assert.match(table, /aria-label="Reenviar correo a invited@example.test"/);
    assert.match(table, /aria-label="Revocar acceso de invited@example.test"/);
});

test(
    "invitation filters search across API pages and keep filters while paging",
    { skip: !base },
    async () => {
        const path = "/organizador/eventos/6/invitaciones";
        const first = await get(`${path}?search=qa-busqueda&status=FAILED`, "ORGANIZER");
        assert.equal(first.status, 200);
        const html = await first.text();
        const table =
            html.match(
                /<table\b[^>]*aria-label="Invitaciones activas"[^>]*>[\s\S]*?<\/table>/
            )?.[0] ?? "";
        assert.equal([...table.matchAll(/role="row"/g)].length, 11);
        assert.doesNotMatch(table, /Correo enviado|qa-busqueda-152@example.test/);
        const nextHref = html.match(/href="([^"]*page=1[^"]*#lista-de-invitaciones)"/)?.[1];
        assert.ok(nextHref);
        const next = new URL(nextHref.replaceAll("&amp;", "&"), base);
        assert.equal(next.searchParams.get("search"), "qa-busqueda");
        assert.equal(next.searchParams.get("status"), "FAILED");
        const second = await get(next.pathname + next.search, "ORGANIZER");
        assert.equal(second.status, 200);
        const secondHtml = await second.text();
        const secondTable =
            secondHtml.match(
                /<table\b[^>]*aria-label="Invitaciones activas"[^>]*>[\s\S]*?<\/table>/
            )?.[0] ?? "";
        assert.equal([...secondTable.matchAll(/role="row"/g)].length, 2);
        assert.match(secondTable, /qa-busqueda-152@example.test/);
    }
);
