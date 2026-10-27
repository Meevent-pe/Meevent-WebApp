// Run only against the explicit local fixture preview; never against production.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fixtureToken } from "./fixtures/workflow-api.mjs";

const base = process.env.WORKFLOW_PREVIEW_URL;
if (base && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) {
    throw new Error("WORKFLOW_PREVIEW_URL must be a local fixture preview URL");
}
async function page(path, authenticated = true) {
    const response = await fetch(`${base}${path}`, {
        headers: authenticated ? { Cookie: `meevent_session=${fixtureToken()}` } : {},
        redirect: "manual",
    });
    return {
        status: response.status,
        html: await response.text(),
        location: response.headers.get("location"),
    };
}
const options = { skip: !base };
test("organizer routes require a session", options, async () => {
    const response = await page("/organizer/events", false);
    assert.ok([307, 308].includes(response.status));
    assert.match(response.location, /login/);
});
test(
    "draft, published, review, profile and answers render using real server clients",
    options,
    async () => {
        for (const [path, expected] of [
            ["/organizer/events", "Borrador QA"],
            ["/organizer/events/1", "Guardar cambios"],
            ["/organizer/events/2", "Cambios del evento publicado"],
            ["/organizer/events/5", "Revisión activa"],
            ["/organizer/profile", "Responsable QA"],
            ["/organizer/events/2/responses", "Taller"],
        ]) {
            const response = await page(path);
            assert.equal(response.status, 200, path);
            assert.ok(response.html.includes(expected), `${path}: ${expected}`);
            assert.ok(!response.html.includes("No se pudieron cargar"), path);
        }
    }
);
test("unknown event and public slug return 404", options, async () => {
    assert.equal((await page("/organizer/events/999")).status, 404);
    assert.equal((await page("/events/missing", false)).status, 404);
});
test(
    "public pause hides superseded description, location and ticket conditions",
    options,
    async () => {
        const response = await page("/events/qa-paused", false);
        assert.equal(response.status, 200);
        assert.ok(!response.html.includes("Información aprobada del evento"));
        assert.ok(!response.html.includes("Dirección anterior que debe ocultarse"));
        assert.ok(!response.html.includes("General QA"));
    }
);
test("public cancellation explains the reason without checkout", options, async () => {
    const response = await page("/events/qa-cancelled", false);
    assert.equal(response.status, 200);
    assert.ok(response.html.includes("Cancelación QA"));
    assert.ok(!response.html.includes('href="/checkout'));
});
