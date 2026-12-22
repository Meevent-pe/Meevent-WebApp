// Run only against the explicit local fixture preview; never against production.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fixtureToken } from "./fixtures/workflow-api.mjs";

const base = process.env.WORKFLOW_PREVIEW_URL;
if (base && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) {
    throw new Error("WORKFLOW_PREVIEW_URL must be a local fixture preview URL");
}
async function page(path, authenticated = true, email) {
    const token = authenticated ? fixtureToken("ORGANIZER", email) : null;
    const response = await fetch(`${base}${path}`, {
        headers: token
            ? { Cookie: `__Host-meevent_session=${token}; meevent_session=${token}` }
            : {},
        redirect: "manual",
    });
    return {
        status: response.status,
        html: await response.text(),
        location: response.headers.get("location"),
        headers: response.headers,
    };
}
const options = { skip: !base };
test("organizer routes require a session", options, async () => {
    const response = await page("/organizador/eventos", false);
    assert.ok([307, 308].includes(response.status));
    assert.match(response.location, /iniciar-sesion/);
});
test("organizer summary shows upcoming public events and work on drafts", options, async () => {
    const overview = await page("/organizador/resumen");
    assert.equal(overview.status, 200);
    assert.match(overview.html, />Próximos eventos<\/h2>/);
    assert.match(
        overview.html,
        /href="\/organizador\/eventos\?status=PUBLISHED"[^>]*>Ver más eventos/
    );
    assert.match(overview.html, />Por atender<\/h2>/);
    assert.match(overview.html, /aria-label="Pedidos de Publicado QA"/);
    assert.doesNotMatch(overview.html, /aria-label="Pedidos de Borrador QA"/);
    assert.match(overview.html, />Continuar borrador<\/p>/);
    assert.match(overview.html, /href="\/organizador\/escanear"/);
    assert.match(overview.html, /id="dashboard-priority-title"[^>]*>Publicado QA<\/h2>/);
    assert.match(overview.html, />Ventas de eventos recientes<\/h2>/);
    assert.doesNotMatch(
        overview.html,
        /Vista del resumen|Indicadores del organizador|Asistencia mensual|Abonos y devoluciones/
    );

    const general = await page("/organizador/resumen?vista=general");
    assert.equal(general.status, 200);
    assert.match(general.html, /id="dashboard-priority-title"[^>]*>Publicado QA<\/h2>/);
});
test(
    "priority summary leads with check-in, event results or the draft as applicable",
    options,
    async () => {
        for (const [email, expected, action] of [
            ["dashboard-upcoming@example.test", "Próximo evento", "Ver pedidos"],
            ["dashboard-checkin@example.test", "Ingreso abierto", "Lista de puerta"],
            ["dashboard-finished@example.test", "Último evento finalizado", "Ver resultados"],
            ["dashboard-draft@example.test", "Siguiente paso", "Continuar borrador"],
        ]) {
            const overview = await page("/organizador/resumen", true, email);
            assert.equal(overview.status, 200);
            const opening = overview.html.indexOf('aria-labelledby="dashboard-priority-title"');
            assert.ok(opening >= 0, email);
            // Next can interleave streamed sections from independent Suspense boundaries.
            const content = overview.html.slice(opening);
            assert.ok(content.includes(expected), expected);
            assert.ok(content.includes(action), action);
            if (email === "dashboard-upcoming@example.test") {
                assert.match(overview.html, />Próximo<\//);
            }
            if (email === "dashboard-draft@example.test") {
                assert.match(overview.html, />No tienes pendientes por ahora<\//);
            }
            if (email === "dashboard-checkin@example.test") {
                assert.match(overview.html, />En curso<\//);
            }
            if (email === "dashboard-finished@example.test") {
                const sales = overview.html
                    .split(">Ventas de eventos recientes</h2>")[1]
                    ?.split("</ul>")[0];
                assert.match(
                    sales ?? "",
                    /Total bruto de los eventos listados<\/dt><dd[^>]*>S\/\s*45\.00<\/dd>/
                );
                assert.match(sales ?? "", />Finalizado<\//);
                assert.match(sales ?? "", /Neto web estimado<\/dt><dd[^>]*>S\/\s*17\.37<\/dd>/);
                assert.match(sales ?? "", /href="\/organizador\/eventos\/2\/resultados#abono-web"/);
            }
        }
    }
);
test(
    "draft, published, review, profile and answers render using real server clients",
    options,
    async () => {
        for (const [path, expected] of [
            ["/organizador/resumen", "Ventas de eventos recientes"],
            ["/organizador/eventos", "Borrador QA"],
            ["/organizador/eventos/1", "Guardar cambios"],
            ["/organizador/eventos/2", "Editar información"],
            ["/organizador/eventos/5", "Revisión:"],
            ["/organizador/perfil", "Responsable QA"],
            ["/organizador/eventos/2/resultados", "Taller"],
        ]) {
            const response = await page(path);
            assert.equal(response.status, 200, path);
            assert.ok(response.html.includes(expected), `${path}: ${expected}`);
            assert.ok(!response.html.includes("No se pudieron cargar"), path);
        }
    }
);
test("event navigation follows the published event across its sections", options, async () => {
    const event = "/organizador/eventos/2";
    const configuration = await page(event);
    const orders = await page(`${event}/pedidos`);
    assert.equal(configuration.status, 200);
    assert.equal(orders.status, 200);
    const eventHeading = /<h1\b[^>]*>Publicado QA<\/h1>/;
    assert.match(configuration.html, eventHeading);
    const eventDetails = configuration.html.match(
        /<div\b[^>]*id="datos"[^>]*>[\s\S]*?(?=<div\b[^>]*id="entradas")/
    )?.[0];
    assert.ok(eventDetails, "Datos del evento");
    assert.match(eventDetails, />Información actual<\/h3>/);
    assert.match(
        eventDetails,
        /<button\b[^>]*aria-expanded="false"[^>]*data-slot="accordion-trigger"[^>]*>[\s\S]*?Editar información[\s\S]*?<\/button>/
    );
    assert.match(eventDetails, /Guardar propuesta privada/);
    assert.doesNotMatch(
        eventDetails,
        /Retirar publicación|Cancelar evento publicado|Eliminar evento/
    );
    assert.match(configuration.html, /<textarea\b[^>]*name="reason"[^>]*>/);
    assert.match(configuration.html, /<button\b[^>]*aria-label="Retirar publicación"[^>]*>/);
    assert.match(configuration.html, /<button\b[^>]*aria-label="Eliminar evento"[^>]*>/);
    assert.match(configuration.html, /<input\b(?=[^>]*type="checkbox")(?=[^>]*name="acknowledge")/);
    assert.match(orders.html, eventHeading);
    assert.equal(configuration.html.match(eventHeading)?.[0], orders.html.match(eventHeading)?.[0]);
    assert.match(orders.html, /<h2\b[^>]*>Pedidos del evento<\/h2>/);
    assert.match(orders.html, /aria-label="Volver a Mis eventos"/);
    assert.match(orders.html, /aria-label="Secciones del evento"/);
    const navigation = orders.html.match(
        /<nav\b[^>]*aria-label="Secciones del evento"[^>]*>[\s\S]*?<\/nav>/
    )?.[0];
    assert.ok(navigation);
    assert.doesNotMatch(navigation, />\s*(Ventas externas|Respuestas|Invitaciones)\s*</);
    assert.match(orders.html, /href="\/organizador\/eventos\/2\/ingreso"/);
    const currentLink = orders.html.match(
        /<a\b[^>]*aria-current="page"[^>]*href="\/organizador\/eventos\/2\/pedidos"[^>]*>|<a\b[^>]*href="\/organizador\/eventos\/2\/pedidos"[^>]*aria-current="page"[^>]*>/
    );
    assert.ok(currentLink, "Pedidos should be the current navigation link");

    const draft = await page("/organizador/eventos/1");
    assert.equal(draft.status, 200);
    assert.doesNotMatch(draft.html, /href="\/organizador\/eventos\/1\/pedidos"/);
    assert.doesNotMatch(draft.html, /href="\/organizador\/eventos\/1\/respuestas"/);
    assert.doesNotMatch(draft.html, /href="\/organizador\/eventos\/1\/previsualizar"/);
    assert.match(draft.html, /data-slot="accordion-item"[^>]*id="vista-previa"/);
    assert.doesNotMatch(draft.html, /<iframe[^>]*previsualizacion\/eventos\/1/);

    const previousPreview = await page("/organizador/eventos/1/previsualizar");
    assert.equal(previousPreview.status, 307);
    assert.equal(previousPreview.location, "/organizador/eventos/1#vista-previa");
});

test("the embedded draft preview is private and uses the public event view", options, async () => {
    const path = "/previsualizacion/eventos/8";
    const preview = await page(path);
    const anonymous = await page(path, false);
    assert.equal(preview.status, 200);
    assert.match(preview.html, /<h1\b[^>]*>Borrador listo QA<\/h1>/);
    assert.doesNotMatch(preview.html, /href="\/eventos\/qa-ready-draft\/inscripcion"/);
    assert.doesNotMatch(anonymous.html, /Borrador listo QA/);
    assert.equal(preview.headers.get("x-frame-options"), "SAMEORIGIN");
    assert.match(preview.headers.get("content-security-policy"), /frame-ancestors 'self'/);
    assert.match(preview.headers.get("cache-control"), /no-store/);
});

test(
    "draft publication progress distinguishes pending, ready and reviewing events",
    options,
    async () => {
        const pending = await page("/organizador/eventos/1");
        assert.equal(pending.status, 200);
        assert.match(pending.html, /aria-valuetext="2 de 3 datos obligatorios completados"/);
        assert.match(pending.html, /href="#datos"[^>]*>Completar datos/);
        assert.doesNotMatch(pending.html, />Ir a Publicación/);

        const ready = await page("/organizador/eventos/8");
        assert.equal(ready.status, 200);
        assert.match(ready.html, /aria-valuetext="3 de 3 datos obligatorios completados"/);
        assert.match(ready.html, /<button\b[^>]*>Solicitar publicación<\/button>/);
        assert.doesNotMatch(ready.html, />Ir a Publicación/);
        assert.match(ready.html, /aria-label="Acciones del evento"/);
        assert.match(ready.html, /form="event-details-8"/);
        assert.doesNotMatch(ready.html, /id="publicacion"/);

        const review = await page("/organizador/eventos/5");
        assert.equal(review.status, 200);
        assert.match(review.html, /Revisión:/);
        assert.doesNotMatch(review.html, /Solicitar publicación/);
        assert.doesNotMatch(review.html, /aria-label="Avance para publicar"/);
    }
);

test("unknown event and public slug return 404", options, async () => {
    const missingEvent = await page("/organizador/eventos/999");
    assert.equal(missingEvent.status, 404);
    assert.ok(missingEvent.html.includes("Contenido no disponible"));
    assert.equal((await page("/eventos/missing", false)).status, 404);
});
test(
    "public pause hides superseded description, location and ticket conditions",
    options,
    async () => {
        const response = await page("/eventos/qa-paused", false);
        assert.equal(response.status, 200);
        assert.match(response.html, /Este evento se está actualizando/);
        assert.match(response.html, /Explorar otros eventos/);
        assert.match(response.html, /Otros eventos que puedes explorar/);
        assert.ok(!response.html.includes("Información aprobada del evento"));
        assert.ok(!response.html.includes("Dirección anterior que debe ocultarse"));
        assert.ok(!response.html.includes("General QA"));
    }
);
test("a pending proposal shows readable changes and locks visibility", options, async () => {
    const { status, html } = await page("/organizador/eventos/3");
    assert.equal(status, 200);
    assert.match(html, /Contenido propuesto/);
    assert.match(html, /Inicio del evento · Lima/);
    assert.match(html, /Nuevo recinto QA/);
    assert.match(html, /2 cambios/);
    assert.match(html, /La visibilidad está bloqueada durante la actualización/);
    assert.match(html, /<button\b(?=[^>]*disabled="")(?=[^>]*aria-labelledby="[^"]*PUBLIC-label")/);
    assert.match(
        html,
        /<button\b(?=[^>]*disabled="")(?=[^>]*aria-labelledby="[^"]*UNLISTED-label")/
    );
    assert.match(
        html,
        /<button\b(?=[^>]*disabled="")(?=[^>]*aria-labelledby="[^"]*INVITE_ONLY-label")/
    );
});
test("public cancellation explains the reason without checkout", options, async () => {
    const response = await page("/eventos/qa-cancelled", false);
    assert.equal(response.status, 200);
    assert.ok(response.html.includes("Cancelación QA"));
    assert.ok(!response.html.includes('href="/pago'));
});

test(
    "event creation and draft editing show age after description and both image inputs",
    options,
    async () => {
        for (const path of ["/organizador/eventos/nuevo", "/organizador/eventos/1"]) {
            const { status, html } = await page(path);
            assert.equal(status, 200, path);
            const description = html.indexOf('id="description"');
            const audience = html.indexOf('id="adultsOnly"');
            assert.ok(description >= 0 && audience > description, path);
            assert.match(
                html,
                /id="adultsOnly"[^>]*role="combobox"|role="combobox"[^>]*id="adultsOnly"/
            );
            assert.match(html, /id="eventBanner"/);
            assert.match(html, /id="eventSquareImage"/);
        }
    }
);
