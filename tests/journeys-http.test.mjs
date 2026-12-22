import assert from "node:assert/strict";
import { test } from "node:test";
import { fixtureToken } from "./fixtures/workflow-api.mjs";

const base = process.env.WORKFLOW_PREVIEW_URL;
if (base && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base))
    throw new Error("Local fixture preview required");
const options = { skip: !base };
const headers = (role, email) => {
    const token = fixtureToken(role, email);
    return { Cookie: `__Host-meevent_session=${token}; meevent_session=${token}` };
};

function request(path, credentials) {
    return fetch(base + path, { headers: credentials, redirect: "manual" });
}

test("event lists paginate ten records and period totals span all pages", options, async () => {
    const owner = headers("ORGANIZER", "period-page@example.test");
    const period = "/organizador/resultados?from=2026-11&to=2026-11";
    for (const [list, page2, countPattern] of [
        [period, `${period}&page=1`, /aria-label="Ver detalle de Evento periodo \d+"/g],
        [
            "/organizador/eventos?status=PUBLISHED",
            "/organizador/eventos?status=PUBLISHED&page=2",
            />Evento listado \d+<\//g,
        ],
    ]) {
        const first = await (await request(list, owner)).text();
        const second = await (await request(page2, owner)).text();
        const rowCount = (html) =>
            [...html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "").matchAll(countPattern)]
                .length;
        assert.equal(rowCount(first), 10);
        assert.equal(rowCount(second), 1);
        if (list === period) {
            for (const html of [first, second]) {
                assert.match(html, /Totales del periodo/);
                assert.match(html, /S\/\s*495\.00/);
                assert.match(html, /Recaudación mensual/);
                assert.match(html, /Comisión Meevent/);
                assert.match(html, /aria-label="Desde, noviembre de 2026"/);
                assert.doesNotMatch(
                    html,
                    /Asistencia por mes|Tipos de entrada más adquiridos|Aplicar periodo/
                );
            }
        }
    }
    const csv = await request(
        "/api/organizer/downloads/sales-results?from=2026-11&to=2026-11",
        owner
    );
    assert.equal(csv.status, 200);
    assert.match(await csv.text(), /event_title;web_gross_cents/);
});

test(
    "ticket and staff routes preserve authentication and per-event visibility",
    options,
    async () => {
        const privatePath = "/cuenta/entradas/QA-0001/reembolsos";
        const guest = await request(privatePath);
        assert.equal(guest.status, 307);
        assert.equal(
            new URL(guest.headers.get("location"), base).searchParams.get("next"),
            privatePath
        );
        assert.equal((await request("/cuenta/ingreso/2", headers("ATTENDEE"))).status, 404);
        const helper = headers("ATTENDEE", "helper@example.test");
        const scanner = await request("/cuenta/ingreso/2", helper);
        assert.equal(scanner.status, 200);
        const html = await scanner.text();
        assert.match(html, /Escanear con cámara/);
        assert.doesNotMatch(html, /Asignar permiso/);
        const tickets = await request("/cuenta/entradas", helper);
        assert.equal(tickets.status, 200);
        const ticketPage = await tickets.text();
        assert.match(ticketPage, />Ver entradas</);
        assert.match(ticketPage, /href="\/cuenta\/entradas\/QA-0001\/reembolsos"/);
        assert.match(ticketPage, /Ayuda y devoluciones/);
        const unavailable = await request("/cuenta/entradas/QA-0003/reembolsos", helper);
        assert.equal(unavailable.status, 200);
        const unavailablePage = await unavailable.text();
        assert.match(unavailablePage, /Por ahora no puedes pedir una devolución por cambio/);
        assert.match(unavailablePage, />team@meevent\.com\.pe<\/p>/);
        assert.match(
            unavailablePage,
            /mailto:team@meevent\.com\.pe\?subject=Ayuda%20con%20el%20pedido%20QA-0003/
        );
        assert.match(unavailablePage, /Escribir a soporte/);
        assert.doesNotMatch(unavailablePage, />Solicitar devolución</);
        const refund = await request(privatePath, helper);
        assert.equal(refund.status, 200);
        assert.match(await refund.text(), /Solicitar devolución/);
    }
);

test(
    "organizer account settings live in the panel while attendee settings keep their route",
    options,
    async () => {
        const owner = headers("ORGANIZER");
        const legacy = await request("/cuenta/ajustes", owner);
        assert.equal(legacy.status, 307);
        assert.equal(legacy.headers.get("location"), "/organizador/ajustes");

        const organizer = await request("/organizador/ajustes", owner);
        assert.equal(organizer.status, 200);
        const panel = await organizer.text();
        assert.match(panel, /Navegación del organizador/);
        assert.match(panel, /Ir al inicio de Meevent/);
        assert.match(panel, />Contáctanos<\/span>/);
        assert.match(panel, /\+51 960 273 439/);
        assert.match(
            panel,
            /<a\b(?=[^>]*href="https:\/\/wa\.me\/51960273439\?text=[^"]+")(?=[^>]*aria-label="Contactar a soporte de Meevent por WhatsApp")[^>]*>/
        );
        assert.match(panel, /Cambiar contraseña/);
        assert.match(panel, /Correo de acceso/);
        assert.match(panel, /Métodos de acceso/);
        assert.doesNotMatch(panel, /id="currentPassword"|Por ahora no es posible eliminar/);

        const attendee = await request("/cuenta/ajustes", headers("ATTENDEE"));
        assert.equal(attendee.status, 200);
        const attendeePanel = await attendee.text();
        assert.doesNotMatch(attendeePanel, /Navegación del organizador/);
        assert.match(attendeePanel, /Cambiar contraseña/);
    }
);

test("orders and door list show at most ten filtered records per page", options, async () => {
    const owner = headers("ORGANIZER");
    const search = "Paginacion QA";
    for (const [section, status, anchor] of [
        ["pedidos", "PAID", "#lista-de-pedidos"],
        ["ingreso", "USED", "#lista-de-puerta"],
    ]) {
        const path = `/organizador/eventos/2/${section}`;
        const channelView = section === "pedidos" ? { vista: "web" } : {};
        const first = await request(
            `${path}?${new URLSearchParams({ ...channelView, search, status })}`,
            owner
        );
        assert.equal(first.status, 200);
        const html = await first.text();
        const table = html.match(/<table\b[\s\S]*?<\/table>/)?.[0] ?? "";
        const pagination =
            html.match(/<nav\b[^>]*aria-label="Paginación"[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? "";
        const nextHref = pagination.match(/href="([^"]*page=1[^"]*)"/)?.[1];
        assert.equal([...table.matchAll(/role="row"/g)].length, 11);
        assert.doesNotMatch(table, /Paginacion QA 110/);
        assert.ok(nextHref);
        const next = new URL(nextHref.replaceAll("&amp;", "&"), base);
        assert.equal(next.pathname, path);
        assert.equal(next.searchParams.get("search"), search);
        assert.equal(next.searchParams.get("status"), status);
        assert.equal(next.searchParams.get("vista"), channelView.vista ?? null);
        assert.equal(next.hash, anchor);

        const second = await request(next.pathname + next.search, owner);
        assert.equal(second.status, 200);
        const secondHtml = await second.text();
        const secondTable = secondHtml.match(/<table\b[\s\S]*?<\/table>/)?.[0] ?? "";
        assert.equal([...secondTable.matchAll(/role="row"/g)].length, 2);
        assert.match(secondTable, /Paginacion QA 110/);
        assert.doesNotMatch(secondTable, /Paginacion QA 109/);
    }
});

test(
    "organizer journeys read each server contract and download private files",
    options,
    async () => {
        const owner = headers("ORGANIZER");
        const event = "/organizador/eventos/2";
        for (const [path, expected] of [
            [event + "/pedidos?search=QA", /Comprador QA/],
            [event + "/ingreso", /Usuario #(?:<!-- -->)?42/],
            ["/organizador/escanear", /Abrir cámara/],
            [event + "/pedidos?vista=puerta", /<table[^>]*aria-label="Ventas rápidas en puerta"/],
            [event + "/resultados", /Cargos de Izipay pendientes de confirmar/],
            [event + "/resultados?attendedOnly=true", /aria-label="Resumen por pregunta"/],
            ["/organizador/resultados?from=2026-11&to=2026-11", /Publicado QA/],
            ["/organizador/resultados?cuenta=1", /Cuenta bancaria/],
        ]) {
            const response = await request(path, owner);
            assert.equal(response.status, 200, path);
            assert.match(await response.text(), expected, path);
        }

        const orders = await (await request(event + "/pedidos", owner)).text();
        assert.doesNotMatch(orders, /href="[^\"]*\/pedidos\/respuestas/);
        assert.doesNotMatch(orders, /href="[^\"]*\/pedidos\/ventas-externas/);
        const legacyExternal = await request(`${event}/pedidos/ventas-externas`, owner);
        assert.equal(legacyExternal.status, 307);
        const quickSales = new URL(legacyExternal.headers.get("location"), base);
        assert.equal(quickSales.pathname, `${event}/pedidos`);
        assert.equal(quickSales.searchParams.get("vista"), "puerta");
        const quickHtml = await (
            await request(quickSales.pathname + quickSales.search, owner)
        ).text();
        const quickTable = quickHtml.match(
            /<table\b[^>]*aria-label="Ventas rápidas en puerta"[^>]*>[\s\S]*?<\/table>/
        )?.[0];
        assert.ok(quickTable);
        assert.match(quickTable, /Gratis QA/);
        assert.doesNotMatch(quickTable, /General QA/);

        const legacySale = await request(`${event}/pedidos/ventas-externas/4`, owner);
        assert.equal(legacySale.status, 307);
        const sale = new URL(legacySale.headers.get("location"), base);
        assert.equal(sale.pathname, `${event}/pedidos`);
        assert.equal(sale.searchParams.get("pedido"), "QA-0002");
        const selectedSale = await (await request(sale.pathname + sale.search, owner)).text();
        assert.match(selectedSale, /Ver detalle del pedido QA-0002/);
        assert.doesNotMatch(selectedSale, /Ver detalle del pedido QA-0001/);
        const legacyScanner = await request("/organizador/escanear/2", owner);
        assert.equal(legacyScanner.status, 307);
        assert.equal(
            new URL(legacyScanner.headers.get("location"), base).pathname,
            "/organizador/escanear"
        );
        const results = await (await request(event + "/resultados", owner)).text();
        assert.match(results, /Recaudación bruta total<\/h3>[\s\S]*?S\/\s*45\.00/);
        assert.ok(
            results.indexOf("Recaudación bruta total") < results.indexOf("event-sales-chart")
        );
        assert.ok(results.indexOf("event-payout-heading") < results.indexOf("event-sales-chart"));
        assert.match(results, /Ventas por canal/);
        assert.match(results, /Entradas en esos pedidos/);
        assert.match(results, /aria-label="Cupos por tipo de entrada"/);
        assert.match(results, /Desglose del abono/);
        assert.match(results, /id="event-answer-results"[^>]*>[^]*?Respuestas del formulario/);
        assert.ok(
            results.indexOf('id="event-attendance-chart"') <
                results.indexOf('id="event-answer-results"')
        );
        assert.match(results, />Charla<\/dt>/);
        const attendedResults = await (
            await request(event + "/resultados?attendedOnly=true", owner)
        ).text();
        assert.match(attendedResults, />Taller<\/dt>/);
        assert.doesNotMatch(attendedResults, />Charla<\/dt>/);
        const refundedPath = `${event}/pedidos?status=REFUNDED`;
        const refunded = await request(refundedPath, owner);
        assert.equal(refunded.status, 200);
        const refundedOrders = await refunded.text();
        assert.match(refundedOrders, /Ver detalle del pedido QA-0004/);
        assert.doesNotMatch(refundedOrders, /Ver detalle del pedido QA-0001/);
        assert.match(results, /Agrupar recaudación/);
        assert.match(results, /Tipo con mayor recaudación[\s\S]*?General QA/);
        assert.match(results, /Filtrar por tipo de entrada/);
        assert.doesNotMatch(results, /href="\/organizador\/resultados\/datos-de-abono"/);
        const accountResults = await (
            await request("/organizador/resultados?from=2026-11&to=2026-11", owner)
        ).text();
        assert.match(accountResults, /aria-label="Recaudación por evento"/);
        assert.match(accountResults, /Ver detalle de Publicado QA/);
        assert.match(accountResults, /Cuenta bancaria/);
        assert.doesNotMatch(accountResults, /Banco QA 1234-5678/);
        const bankRedirect = await request("/organizador/resultados/datos-de-abono", owner);
        assert.equal(bankRedirect.status, 307);
        assert.equal(bankRedirect.headers.get("location"), "/organizador/resultados?cuenta=1");
        assert.match(accountResults, /17\.37/);
        assert.match(orders, /aria-label="Pedidos del evento"/);
        assert.match(orders, /aria-label="Ver detalle del pedido QA-0001"/);
        assert.match(orders, /Devolución pendiente/);
        assert.match(orders, /Devolución parcial confirmada/);
        assert.match(orders, /Registrar venta externa/);
        const oldExternal = await request(`${event}/ventas-externas?page=1`, owner);
        assert.equal(oldExternal.status, 307);
        assert.equal(
            oldExternal.headers.get("location"),
            `${event}/pedidos/ventas-externas?page=1`
        );
        for (const section of ["respuestas", "pedidos/respuestas"]) {
            const oldAnswers = await request(`${event}/${section}?attendedOnly=true`, owner);
            assert.equal(oldAnswers.status, 307);
            assert.equal(
                oldAnswers.headers.get("location"),
                `${event}/resultados?attendedOnly=true#respuestas-del-formulario`
            );
        }
        const ordersTable = orders.match(
            /<table\b[^>]*aria-label="Pedidos del evento"[^>]*>[\s\S]*?<\/table>/
        )?.[0];
        assert.ok(ordersTable);
        assert.deepEqual(
            [...ordersTable.matchAll(/<th\b[^>]*scope="col"[^>]*>([^<]+)<\/th>/g)].map(
                (header) => header[1]
            ),
            ["Comprador", "Fecha", "Total", "Estado", "Acciones"]
        );
        assert.doesNotMatch(
            ordersTable,
            /aria-label="(?:Ver entradas|Reenviar entradas|Descargar PDF) del pedido/
        );
        assert.match(ordersTable, /aria-label="Ver detalle del pedido QA-0003"/);
        const door = await (await request(event + "/ingreso", owner)).text();
        assert.match(door, /aria-label="Lista de puerta"/);
        assert.match(door, /aria-label="Escanear QR"/);
        assert.doesNotMatch(door, /Escanear con cámara|Validar código/);
        assert.match(door, /aria-label="Ver pedido QA-0001"/);
        const orderTickets = await (await request(event + "/ingreso?search=QA-0001", owner)).text();
        assert.match(orderTickets, /entradas emitidas/);
        assert.match(orderTickets, /Acompañante QA/);
        assert.match(door, /aria-label="Revertir ingreso de la entrada 90"/);
        assert.match(door, /aria-label="Historial de correcciones de la entrada 90"/);
        const filteredOrders = await (
            await request(event + "/pedidos?search=QA&status=ASSISTED", owner)
        ).text();
        assert.match(filteredOrders, /aria-label="Ver detalle del pedido QA-0002"/);
        assert.doesNotMatch(filteredOrders, /aria-label="Ver detalle del pedido QA-0001"/);
        const webOrders = await (await request(event + "/pedidos?vista=web", owner)).text();
        assert.match(
            webOrders,
            /aria-current="page" href="[^"]*vista=web"[^>]*>[\s\S]*?Pedidos web/
        );
        assert.match(webOrders, /Ver detalle del pedido QA-0001/);
        assert.match(webOrders, /Ver detalle del pedido QA-0003/);
        assert.match(webOrders, /Ver detalle del pedido QA-0004/);
        assert.doesNotMatch(webOrders, /Ver detalle del pedido QA-0002/);
        const csvPath = "/api/organizer/downloads/events/2/orders";
        const webCsv = await request(
            `${csvPath}?channel=WEB&status=REFUNDED&search=QA-0004`,
            owner
        );
        assert.equal(webCsv.status, 200);
        assert.equal(await webCsv.text(), "order_number;status\nQA-0004;REFUNDED");
        const assistedCsv = await request(`${csvPath}?channel=ASSISTED`, owner);
        assert.equal(assistedCsv.status, 200);
        assert.equal(await assistedCsv.text(), "order_number;status\nQA-0002;ASSISTED");
        const availableAtDoor = await (
            await request(event + "/ingreso?status=VALID", owner)
        ).text();
        assert.match(availableAtDoor, /No se encontraron entradas/);
        assert.equal((await request("/api/organizer/downloads/orders/QA-0001", owner)).status, 404);
        const pdfPath = "/api/organizer/downloads/orders/QA-0002";
        assert.equal((await request(pdfPath, headers("ATTENDEE"))).status, 403);
        const pdf = await request(pdfPath, owner);
        assert.equal(pdf.status, 200);
        assert.equal(pdf.headers.get("content-type"), "application/pdf");
        assert.match(pdf.headers.get("cache-control"), /no-store/);
        assert.equal(await pdf.text(), "%PDF-1.4 fixture");
        const csv = await request(
            "/api/organizer/downloads/results?from=2026-11&to=2026-11",
            owner
        );
        assert.equal(csv.status, 200);
        assert.match(await csv.text(), /Publicado QA;2/);
    }
);
