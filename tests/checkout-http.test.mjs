import assert from "node:assert/strict";
import { test } from "node:test";

const base = process.env.WORKFLOW_PREVIEW_URL;
const fixtureApi = process.env.WORKFLOW_FIXTURE_API_URL ?? "http://127.0.0.1:38431/api/v1";
if (base && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base))
    throw new Error("Local fixture preview required");
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+\/api\/v1$/.test(fixtureApi))
    throw new Error("Local fixture API required");
test(
    "checkout review/resultado routes preserve access checks and authoritative payment status",
    { skip: !base },
    async () => {
        // Uses only the explicit synthetic API from docs/api-workflows.md.
        const created = await fetch(
            fixtureApi + "/public/events/qa-published/register",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    captchaToken: "synthetic",
                    items: [
                        { ticketTypeId: 20, quantity: 2 },
                        { ticketTypeId: 21, quantity: 1 },
                    ],
                }),
            }
        );
        const order = await created.json();
        assert.ok(order.orderNumber);
        const path = `/pago/${order.orderNumber}`;
        const headers = {
            Cookie: `meevent_checkout_${order.orderNumber}=${order.checkoutAccessToken}; meevent_checkout_event_${order.orderNumber}=qa-published`,
        };
        const withoutAccess = await (await fetch(`${base}${path}/resultado`)).text();
        assert.ok(!withoutAccess.includes("Compra confirmada."));
        const pending = await fetch(`${base}${path}/resultado`, { headers, redirect: "manual" });
        assert.equal(pending.status, 307);
        assert.ok(pending.headers.get("location").endsWith(path));
        const checkout = await (await fetch(`${base}${path}`, { headers })).text();
        assert.ok(checkout.includes("Completa tu pago"));
        assert.ok(checkout.includes("Resumen del pedido"));
        assert.ok(checkout.includes("Total de la reserva"));
        assert.ok(checkout.includes("General QA"));
        assert.ok(checkout.includes("Gratis QA"));
        assert.match(checkout.replaceAll("<!-- -->", ""), /3 entradas/);
        assert.ok(checkout.includes("Recinto QA"));
        assert.ok(checkout.includes("Volver al evento"));
        assert.ok(!checkout.includes(order.checkoutAccessToken));
        assert.ok(!checkout.includes("ext/classic.css"));
        await fetch(`${fixtureApi}/__qa/paid/${order.orderNumber}`, {
            method: "POST",
        });
        const result = await (await fetch(`${base}${path}/resultado`, { headers })).text();
        assert.ok(result.includes("Resultado de tu compra"));
        assert.ok(result.includes("Compra confirmada."));
        assert.ok(result.includes("General QA"));
        assert.ok(result.includes("Gratis QA"));
        assert.ok(result.includes("Ver mis entradas"));
        assert.ok(!result.includes("Abrir pago seguro con Izipay"));
    }
);

test(
    "a free reservation offers email confirmation without entering the payment step",
    { skip: !base },
    async () => {
        const created = await fetch(
            fixtureApi + "/public/events/qa-published/register",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    captchaToken: "synthetic",
                    items: [{ ticketTypeId: 21, quantity: 1 }],
                }),
            }
        );
        assert.equal(created.status, 200);
        const order = await created.json();
        assert.equal(order.totalCents, 0);
        const path = `/pago/${order.orderNumber}`;
        const headers = {
            Cookie: `meevent_checkout_${order.orderNumber}=${order.checkoutAccessToken}`,
        };
        const entry = await fetch(`${base}${path}`, { headers, redirect: "manual" });
        assert.equal(entry.status, 307);
        assert.ok(entry.headers.get("location").endsWith("/resultado"));
        const html = await (await fetch(`${base}${path}/resultado`, { headers })).text();
        assert.match(html, /Reenviar correo de confirmación/);
        assert.doesNotMatch(html, /Abrir pago seguro con Izipay|ext\/classic\.css|>Pago<\/li>/);
    }
);
