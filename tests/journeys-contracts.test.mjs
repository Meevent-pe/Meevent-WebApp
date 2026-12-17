import assert from "node:assert/strict";
import { test } from "node:test";
import { refundAvailability } from "../src/features/admissions/lib/refunds.ts";
import {
    getAuthenticatedHome,
    journeyReturnPath,
} from "../src/features/auth/lib/auth-navigation.ts";
import { amountInCents, checkInWindow } from "../src/features/admissions/lib/view.ts";

test("attendees land on their tickets and organizers land on their dashboard", () => {
    assert.equal(getAuthenticatedHome("ATTENDEE"), "/cuenta/entradas");
    assert.equal(getAuthenticatedHome("ORGANIZER"), "/organizador/resumen");
});

test("login keeps the intended private journey", () => {
    for (const path of [
        "/cuenta/entradas/MEV-2026-100/reembolsos",
        "/cuenta/ingreso/12",
        "/organizador/eventos/12/ingreso/90",
        "/organizador/eventos/12/ventas-externas/4",
        "/organizador/resultados/datos-de-abono",
    ])
        assert.equal(journeyReturnPath(path), path);
    for (const invalid of [
        "//example.test",
        "/cuenta/../hello",
        "/organizador/eventos/2/unknown",
        "/cuenta/ingreso%2F1",
    ])
        assert.equal(journeyReturnPath(invalid), undefined);
});

test("existing sign-in return links resolve to their Spanish routes", () => {
    for (const [oldPath, newPath] of [
        ["/account/tickets/MEV-01/refunds", "/cuenta/entradas/MEV-01/reembolsos"],
        ["/organizer/profile", "/organizador/perfil"],
        ["/organizer/payout-settings", "/organizador/resultados/datos-de-abono"],
        ["/organizer/events/12/responses", "/organizador/eventos/12/respuestas"],
        ["/events/encuentro/register", "/eventos/encuentro/inscripcion"],
    ])
        assert.equal(journeyReturnPath(oldPath), newPath);
    assert.equal(
        journeyReturnPath("/organizer/events/12/responses?next=//example.test"),
        undefined
    );
});

test("external totals preserve integer cents and reject partial input", () => {
    assert.equal(amountInCents("30,50"), 3050);
    assert.equal(amountInCents("20.1"), 2010);
    assert.equal(amountInCents("0"), 0);
    for (const invalid of ["10.123", "-5", "1e3", "0x20", "", "1,000.00"])
        assert.equal(amountInCents(invalid), null);
});

test("staff window is inclusive at opening and exclusive at closing", () => {
    const start = "2026-11-27T19:00:00-05:00";
    const finish = "2026-11-27T22:00:00-05:00";
    const open = Date.parse("2026-11-27T18:00:00-05:00");
    const close = Date.parse("2026-11-27T23:00:00-05:00");
    assert.equal(checkInWindow(start, finish, open - 1).open, false);
    assert.equal(checkInWindow(start, finish, open).open, true);
    assert.equal(checkInWindow(start, finish, close - 1).open, true);
    assert.equal(checkInWindow(start, finish, close).closed, true);
});

test("refunds explain absent changes, closed windows, unavailable tickets and registered refunds", () => {
    const ticket = { id: 90, name: "General", status: "VALID" };
    const open = {
        change_id: 7,
        communicated_at: null,
        refund_until: "2026-12-20T20:00:00Z",
        window_open: true,
    };
    const closed = { ...open, window_open: false };
    assert.equal(refundAvailability({ tickets: [ticket], changes: [] }, []).status, "no-change");
    assert.deepEqual(refundAvailability({ tickets: [ticket], changes: [closed] }, []), {
        status: "closed",
        deadline: closed.refund_until,
    });
    assert.equal(
        refundAvailability({ tickets: [{ ...ticket, status: "USED" }], changes: [open] }, [])
            .status,
        "no-tickets"
    );
    assert.equal(
        refundAvailability({ tickets: [ticket], changes: [open] }, [{ ticketIds: [90] }]).status,
        "registered"
    );
    assert.deepEqual(refundAvailability({ tickets: [ticket], changes: [closed, open] }, []), {
        status: "available",
        tickets: [ticket],
        changes: [open],
    });
});
