import assert from "node:assert/strict";
import { test } from "node:test";

const base = process.env.WORKFLOW_PREVIEW_URL;
if (base && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base))
    throw new Error("Local fixture preview required");
test(
    "checkout review/result routes preserve access checks and authoritative payment status",
    { skip: !base },
    async () => {
        // Uses only the explicit synthetic API from docs/api-workflows.md.
        const created = await fetch(
            "http://127.0.0.1:38431/api/v1/public/events/qa-published/register",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    captchaToken: "synthetic",
                    items: [{ ticketTypeId: 20, quantity: 1 }],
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
        assert.ok(!withoutAccess.includes("Pago confirmado."));
        const pending = await fetch(`${base}${path}/resultado`, { headers, redirect: "manual" });
        assert.equal(pending.status, 307);
        assert.ok(pending.headers.get("location").endsWith(path));
        const checkout = await (await fetch(`${base}${path}`, { headers })).text();
        assert.ok(checkout.includes("Completa tu pago"));
        assert.ok(checkout.includes("Volver al evento"));
        assert.ok(!checkout.includes(order.checkoutAccessToken));
        await fetch(`http://127.0.0.1:38431/api/v1/__qa/paid/${order.orderNumber}`, {
            method: "POST",
        });
        const result = await (await fetch(`${base}${path}/resultado`, { headers })).text();
        assert.ok(result.includes("Resultado de tu compra"));
        assert.ok(result.includes("Pago confirmado."));
        assert.ok(!result.includes("Abrir pago seguro con Izipay"));
    }
);
