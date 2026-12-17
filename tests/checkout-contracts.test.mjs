import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutFailure } from "../src/features/checkout/error-result.ts";
test("API field errors and support reference survive checkout error mapping", () => {
    const result = checkoutFailure({
        code: "VALIDATION_ERROR",
        message: "Revisa tus datos",
        traceId: "synthetic-trace",
        fieldErrors: [
            { field: "buyerDni", message: "El DNI debe tener ocho dígitos" },
            { field: "formResponseJson", message: "Falta una confirmación" },
        ],
    });
    assert.equal(result.success, false);
    assert.equal(result.code, "VALIDATION_ERROR");
    assert.equal(result.fieldErrors.buyerDni, "El DNI debe tener ocho dígitos");
    assert.equal(result.fieldErrors.formResponseJson, "Falta una confirmación");
    assert.equal(result.traceId, "synthetic-trace");
});
import {
    registrationSchema,
    guestRegistrationSchema,
    registrationResponseSchema,
    checkoutStatusSchema,
    signedReturnSchema,
    checkoutMessage,
    showsPaymentStep,
} from "../src/features/checkout/schemas.ts";
const request = {
    captchaToken: "test-only",
    buyerFullName: "Comprador QA",
    buyerEmail: "qa@example.test",
    buyerDni: "00000001",
    items: [{ ticketTypeId: 1, quantity: 2 }],
};
const pending = {
    orderNumber: "MEV-2026-000001",
    status: "PENDING",
    totalCents: 2550,
    expiresAt: null,
    fulfillmentBlocked: false,
};

test("only guest registration needs a delivery email in the form payload", () => {
    const withoutEmail = { ...request, buyerEmail: undefined };
    assert.equal(registrationSchema.safeParse(withoutEmail).success, true);
    assert.equal(guestRegistrationSchema.safeParse(withoutEmail).success, false);
    assert.equal(guestRegistrationSchema.parse(request).buyerEmail, request.buyerEmail);
});

test("a refunded order with fulfillment blocked reports the completed refund", () => {
    assert.match(
        checkoutMessage({ ...pending, status: "REFUNDED", fulfillmentBlocked: true }),
        /reembolsada/
    );
});
test("registration preserves DNI leading zeroes, uses integer quantities and requires captcha", () => {
    assert.equal(registrationSchema.parse(request).buyerDni, "00000001");
    for (const patch of [
        { buyerDni: "1" },
        { captchaToken: "" },
        { items: [{ ticketTypeId: 1, quantity: 1.5 }] },
        {
            items: [
                { ticketTypeId: 1, quantity: 6 },
                { ticketTypeId: 2, quantity: 5 },
            ],
        },
    ])
        assert.equal(registrationSchema.safeParse({ ...request, ...patch }).success, false);
});
test("client supplied prices are not forwarded as the authoritative quote", () => {
    const value = registrationSchema.parse({
        ...request,
        totalCents: 1,
        items: [{ ticketTypeId: 1, quantity: 1, priceCents: 1 }],
    });
    assert.equal("totalCents" in value, false);
    assert.equal("priceCents" in value.items[0], false);
});
test("register response requires a guest capability, even when provider initialization failed", () => {
    const response = {
        orderNumber: pending.orderNumber,
        totalCents: 2550,
        expiresAt: "2026-11-06T12:00:00Z",
        checkoutAccessToken: "a".repeat(43),
    };
    assert.equal(registrationResponseSchema.safeParse(response).success, true);
    assert.equal(
        registrationResponseSchema.safeParse({ ...response, checkoutAccessToken: undefined })
            .success,
        false
    );
});
test("only signed return payloads reach backend verification", () => {
    assert.equal(signedReturnSchema.safeParse({ status: "PAID" }).success, false);
    assert.equal(
        signedReturnSchema.safeParse({
            "kr-answer": "{}",
            "kr-hash": "0".repeat(64),
            "kr-hash-algorithm": "sha256_hmac",
        }).success,
        true
    );
});
test("blocked money and oversold orders never promise ticket delivery or suggest paying again", () => {
    for (const patch of [
        { status: "PAID", fulfillmentBlocked: true },
        { status: "PAID_OVERSOLD" },
    ]) {
        const text = checkoutMessage(checkoutStatusSchema.parse({ ...pending, ...patch }));
        assert.match(text, /devolución/);
        assert.match(text, /No vuelvas a pagar/);
    }
});
test("free orders require email confirmation instead of a paid message", () => {
    assert.match(
        checkoutMessage({ ...pending, status: "PENDING_VERIFICATION", totalCents: 0 }),
        /correo/
    );
});
test("an order awaiting payment verification hides the payment step", () => {
    assert.equal(showsPaymentStep(checkoutStatusSchema.parse(pending)), true);
    const order = checkoutStatusSchema.parse({ ...pending, awaitingPaymentConfirmation: true });
    assert.equal(showsPaymentStep(order), false);
    assert.match(checkoutMessage(order), /verificando la autorización/);
    assert.match(checkoutMessage(order), /No vuelvas a pagar/);
    assert.match(checkoutMessage({ ...order, status: "EXPIRED" }), /verificando la autorización/);
});

test("a confirmed paid order offers ticket delivery and closes the payment step", () => {
    const order = checkoutStatusSchema.parse({ ...pending, status: "PAID" });
    assert.equal(showsPaymentStep(order), false);
    assert.match(checkoutMessage(order), /Compra confirmada.*entradas por correo/);
});
