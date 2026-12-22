// Explicit test-only HTTP fixture. Never start this as the application backend.
import { createServer } from "node:http";
import { createHmac } from "node:crypto";
import { pathToFileURL } from "node:url";
import {
    createCatalogDemo,
    demoCategories,
    demoLimaDate,
    demoOrganizerName,
} from "./catalog-demo.mjs";

export function fixtureToken(role = "ORGANIZER", email = "qa@example.test") {
    const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const unsigned = `${encode({ alg: "HS256" })}.${encode({ sub: email, role, auth_provider: "LOCAL", exp: Math.floor(Date.now() / 1000) + 3600, token_type: "access", auth_version: 1, auth_methods: ["PASSWORD"] })}`;
    return `${unsigned}.${createHmac("sha256", "fixture-only-not-a-real-key").update(unsigned).digest("base64url")}`;
}
export function createWorkflowFixture({ catalogDemo = false } = {}) {
    const requests = [];
    const checkoutOrders = new Map();
    const checkoutOwners = new Map();
    const scans = new Set();
    const refundHistory = [];
    let doorTicketUsed = true;
    const checkInStaff = new Map([
        [77, { userId: 77, email: "helper@example.test", grantedAt: "2026-11-27T10:00:00Z" }],
    ]);
    const doorReceipts = new Map();
    const assistedReceipts = new Map();
    const confirmedVerificationTokens = new Set();
    const paginationRecords = Array.from({ length: 11 }, (_, index) => ({
        id: 200 + index,
        orderNumber: `QA-PAGE-${100 + index}`,
        name: `Paginacion QA ${100 + index}`,
    }));
    const future = (hours) => new Date(Date.now() + hours * 3600000).toISOString();
    const base = {
        id: 1,
        slug: "qa-draft",
        title: "Borrador QA",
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
        situation: "UPCOMING",
        salesEnabled: false,
        contentVersion: 1,
        salesPaused: false,
    };
    const published = {
        ...base,
        id: 2,
        slug: "qa-published",
        title: "Publicado QA",
        description: "Información aprobada del evento",
        status: "PUBLISHED",
        startsAt: future(720),
        endsAt: future(722),
        timezone: "America/Lima",
        venueName: "Recinto QA",
        address: "Dirección QA",
        cityId: 1,
        latitude: -12,
        longitude: -77,
        firstPublishedAt: new Date().toISOString(),
        editable: false,
        reviewStatus: "APPROVED",
        salesEnabled: true,
    };
    const events = new Map([
        [1, base],
        [2, published],
        [
            3,
            {
                ...published,
                id: 3,
                slug: "qa-paused",
                title: "Pausado QA",
                salesPaused: true,
                salesEnabled: false,
            },
        ],
        [
            4,
            {
                ...published,
                id: 4,
                slug: "qa-cancelled",
                title: "Cancelado QA",
                status: "CANCELLED",
                cancellationReason: "Cancelación QA",
                salesEnabled: false,
            },
        ],
        [
            5,
            {
                ...base,
                id: 5,
                slug: "qa-review",
                title: "Revisión activa QA",
                editable: false,
                reviewStatus: "IN_REVIEW",
            },
        ],
    ]);
    const organizerName = catalogDemo ? demoOrganizerName : "Organización QA";
    const identity = {
        legalName: "Responsable QA",
        displayName: organizerName,
        dni: "00000001",
        ruc: null,
        birthDate: "1990-01-01",
        contactPhone: "+51900000000",
        organizerLegalVersion: "mvp-1",
    };
    const profile = {
        ...identity,
        id: 1,
        logoUrl: null,
        bio: "",
        verified: true,
        createdAt: new Date().toISOString(),
        profileComplete: true,
        missingFields: [],
    };
    const review = {
        status: "APPROVED",
        reason: null,
        nextUpdateAllowedAt: null,
        canSubmit: false,
        canEditIdentity: true,
        proposedIdentity: { ...identity },
    };
    events.set(6, { ...published, id: 6, slug: "qa-invited", title: "Sesión reservada QA" });
    events.set(7, { ...published, id: 7, slug: "qa-sold-out", title: "Concierto agotado QA" });
    events.set(8, {
        ...published,
        id: 8,
        slug: "qa-ready-draft",
        title: "Borrador listo QA",
        bannerUrl: "https://res.cloudinary.com/meevent/image/upload/qa-ready.png",
        status: "DRAFT",
        firstPublishedAt: null,
        reviewStatus: "NOT_SUBMITTED",
        editable: true,
        salesEnabled: false,
    });
    const visibility = new Map([
        [2, { visibility: "PUBLIC", categorySlug: "musica" }],
        [3, { visibility: "PUBLIC", categorySlug: "musica" }],
        [6, { visibility: "INVITE_ONLY", categorySlug: null }],
        [7, { visibility: "PUBLIC", categorySlug: "musica" }],
    ]);
    if (catalogDemo) {
        events.clear();
        visibility.clear();
        for (const example of createCatalogDemo()) {
            events.set(example.id, { ...published, ...example });
            visibility.set(example.id, {
                visibility: "PUBLIC",
                categorySlug: example.category.slug,
            });
        }
    }
    const invited = new Map([
        [
            "invited@example.test",
            {
                id: 1,
                email: "invited@example.test",
                grantedAt: future(-1),
                deliveryStatus: "SENT",
                deliveryRequestedAt: future(-1),
            },
        ],
    ]);
    for (let index = 1; index <= 52; index++) {
        const email = `qa-busqueda-${100 + index}@example.test`;
        invited.set(email, {
            id: index + 1,
            email,
            grantedAt: future(-2),
            deliveryStatus: index <= 10 || index === 52 ? "FAILED" : "SENT",
            deliveryRequestedAt: future(-2),
        });
    }
    let inviteSequence = invited.size;
    let pendingAccount;
    const settingsFor = (id) =>
        visibility.get(id) ?? { visibility: "UNLISTED", categorySlug: null };
    const canSee = (event, claims) =>
        settingsFor(event.id).visibility !== "INVITE_ONLY" ||
        claims.role === "ORGANIZER" ||
        invited.has(claims.sub);
    const tickets = new Map();
    const forms = new Map();
    const changes = new Map();
    const questions = [
        {
            key: "preference",
            label: "Preferencia de actividad",
            type: "select",
            required: false,
            options: ["Taller", "Charla"],
            minValue: null,
            maxValue: null,
        },
    ];
    for (const id of events.keys()) {
        tickets.set(id, [
            {
                id: id * 10,
                eventId: id,
                name: catalogDemo ? "Entrada general" : "General QA",
                description: catalogDemo ? "Acceso al evento de demostración." : "Entrada QA",
                priceCents: events.get(id).priceCents ?? 2550,
                currency: "PEN",
                quantityTotal: 100,
                quantityPaid: 0,
                quantityReserved: 0,
                quantityAvailable: 100,
                salesStartAt: null,
                salesEndAt: null,
                effectiveSalesStartAt: null,
                effectiveSalesEndAt: null,
                maxPerOrder: 2,
                salesStatus: id === 7 ? "SOLD_OUT" : "ON_SALE",
                isActive: true,
            },
        ]);
        if (id === 2) {
            tickets
                .get(id)
                .push({ ...tickets.get(id)[0], id: 21, name: "Gratis QA", priceCents: 0 });
        }
        forms.set(id, { id, version: 1, schemaJson: questions });
        changes.set(id, []);
        if (!catalogDemo && id === 3) {
            changes.set(id, [
                {
                    id: 1,
                    eventId: id,
                    sourceVersion: published.contentVersion,
                    revision: 0,
                    status: "PENDING",
                    essential: true,
                    previousData: {
                        title: "Pausado QA",
                        starts_at: published.startsAt,
                        venue_name: published.venueName,
                        address: published.address,
                        city_id: published.cityId,
                        latitude: -12,
                        longitude: -77,
                        timezone: "America/Lima",
                    },
                    proposedData: {
                        title: "Pausado QA",
                        starts_at: future(800),
                        venue_name: "Nuevo recinto QA",
                        address: published.address,
                        city_id: published.cityId,
                        latitude: -12.1,
                        longitude: -77.1,
                        timezone: "America/Lima",
                    },
                    reason: "Cambio de fecha y ubicación",
                    decisionReason: null,
                    submittedAt: new Date().toISOString(),
                    decidedAt: null,
                },
            ]);
        }
    }
    const server = createServer(async (request, response) => {
        const url = new URL(request.url, "http://127.0.0.1");
        const path = url.pathname.replace(/^\/api\/v1/, "");
        let raw = "";
        for await (const chunk of request) raw += chunk;
        let body;
        try {
            body = raw ? JSON.parse(raw) : undefined;
        } catch {
            response.writeHead(400);
            response.end();
            return;
        }
        requests.push({
            method: request.method,
            path,
            body: path.startsWith("/auth/") ? undefined : body,
        });
        const send = (code, data) => {
            response.writeHead(code, { "Content-Type": "application/json" });
            response.end(code === 204 ? undefined : JSON.stringify(data));
        };
        const error = (code, message) =>
            send(code, {
                code: code === 404 ? "RESOURCE_NOT_FOUND" : "VALIDATION_ERROR",
                message,
                traceId: "fixture-trace",
            });
        if (path === "/__qa/requests") return send(200, requests);
        const claimsSegment = request.headers.authorization?.split(".")[1];
        const claims = claimsSegment ? JSON.parse(Buffer.from(claimsSegment, "base64url")) : {};
        const pageOf = (content) => ({
            content,
            page: {
                size: 20,
                number: 0,
                totalElements: content.length,
                totalPages: content.length ? 1 : 0,
            },
        });
        const filterRecords = (rows, paginate = true) => {
            const search = url.searchParams.get("search")?.toLowerCase();
            const status = url.searchParams.get("status");
            const channel = url.searchParams.get("channel");
            const page = Number(url.searchParams.get("page") ?? "0");
            const size = Number(url.searchParams.get("size") ?? "20");
            const filtered = rows.filter(
                (row) =>
                    (!status || row.status === status) &&
                    (!channel || (channel === "ASSISTED") === (row.status === "ASSISTED")) &&
                    (!search ||
                        [
                            row.orderNumber,
                            row.buyerFullName,
                            row.buyerEmail,
                            row.attendeeFullName,
                        ].some((field) => field?.toLowerCase().includes(search)))
            );
            return {
                content: paginate ? filtered.slice(page * size, (page + 1) * size) : filtered,
                page: {
                    size,
                    number: page,
                    totalElements: filtered.length,
                    totalPages: Math.ceil(filtered.length / size),
                },
            };
        };
        const ticket = {
            id: 90,
            orderNumber: "QA-0001",
            eventId: 2,
            eventTitle: published.title,
            eventSlug: published.slug,
            startsAt: published.startsAt,
            endsAt: published.endsAt,
            timezone: published.timezone,
            ticketTypeName: "General QA",
            status: "VALID",
            issuedAt: future(-1),
            usedAt: null,
            qrCode: "eed63cce-1498-4640-97b4-6d8913d0b477",
        };
        const attendance = {
            eventId: 2,
            title: published.title,
            checkInClosesAt: published.endsAt,
            attendanceFinal: true,
            eligibleTickets: 3,
            webAttendees: 1,
            doorAttendees: 1,
            totalAttendees: 2,
            absentTickets: 1,
            attendancePercent: 66.67,
        };
        const file = (mime, value) => {
            response.writeHead(200, { "Content-Type": mime });
            return response.end(value);
        };
        const refundTicket = refundHistory.length
            ? { ...ticket, status: "CANCELLED", qrCode: null }
            : ticket;
        if (path === "/account/orders/pending") {
            if (!claims.sub) return error(401, "Requiere sesión");
            return send(
                200,
                [...checkoutOrders.values()]
                    .filter(
                        (order) =>
                            checkoutOwners.get(order.orderNumber) === claims.sub &&
                            order.status === "PENDING" &&
                            order.totalCents > 0
                    )
                    .map((order) => ({
                        orderNumber: order.orderNumber,
                        title: order.summary.event.title,
                        slug: order.summary.event.slug,
                        bannerUrl: order.summary.event.bannerUrl,
                        totalCents: order.totalCents,
                        expiresAt: order.expiresAt,
                    }))
            );
        }
        if (path === "/account/tickets") {
            if (!claims.sub) return error(401, "Requiere sesión");
            const orders = catalogDemo
                ? [refundTicket, { ...ticket, id: 91, orderNumber: "QA-0003" }]
                : [refundTicket];
            return send(200, pageOf(orders));
        }
        if (path === "/account/check-in/events")
            return send(
                200,
                claims.sub === "helper@example.test" && checkInStaff.has(77)
                    ? [
                          {
                              eventId: 2,
                              title: published.title,
                              startsAt: published.startsAt,
                              endsAt: published.endsAt,
                              timezone: published.timezone,
                          },
                      ]
                    : []
            );
        if (path === "/account/orders/QA-0001/refunds/eligibility")
            return send(200, {
                tickets: [{ id: 90, name: "General QA", status: refundTicket.status }],
                changes: [
                    {
                        change_id: 7,
                        communicated_at: future(-1),
                        refund_until: future(47),
                        window_open: true,
                    },
                ],
            });
        if (path === "/account/orders/QA-0003/refunds/eligibility") {
            return send(200, {
                tickets: [{ id: 91, name: "General QA", status: "VALID" }],
                changes: [],
            });
        }
        if (path === "/account/orders/QA-0003/refunds" && request.method === "GET")
            return send(200, []);
        if (path === "/account/orders/QA-0001/refunds") {
            if (request.method === "GET") return send(200, refundHistory);
            if (request.method === "POST") {
                if (
                    body?.changeId !== 7 ||
                    body?.ticketIds?.length !== 1 ||
                    body.ticketIds[0] !== 90
                )
                    return error(400, "Selecciona una entrada de prueba válida.");
                if (!refundHistory.length) {
                    refundHistory.push({
                        id: 1,
                        changeId: 7,
                        amountCents: 2550,
                        status: "PENDING",
                        createdAt: future(0),
                        confirmedAt: null,
                        ticketIds: [90],
                    });
                }
                return send(202, refundHistory[0]);
            }
        }
        if (path === "/organizer/orders/QA-0002/tickets.pdf")
            return claims.role === "ORGANIZER"
                ? file("application/pdf", "%PDF-1.4 fixture")
                : error(403, "Requiere organizador");
        if (path === "/organizer/orders/QA-0001/tickets.pdf")
            return error(404, "No hay entradas disponibles para descargar.");
        if (path === "/organizer/orders/QA-0002/resend-email" && request.method === "POST") {
            if (claims.role !== "ORGANIZER") return error(403, "Requiere organizador");
            response.setHeader("Retry-After", "30");
            return send(429, {
                code: "TICKET_RESEND_COOLDOWN",
                message: "Espera antes de reenviar.",
            });
        }
        if (path === "/organizer/attendance-summary")
            return send(
                200,
                claims.sub === "dashboard-draft@example.test"
                    ? { months: [], events: [] }
                    : {
                          months: [
                              {
                                  month: url.searchParams.get("from"),
                                  completedEvents: 1,
                                  totalAttendees: 2,
                                  averageAttendance: 2,
                              },
                          ],
                          events: [attendance],
                      }
            );
        if (path === "/organizer/results.csv")
            return file("text/csv; charset=utf-8", "Evento;Asistentes\nPublicado QA;2");
        if (path === "/organizer/sales-results.csv")
            return file(
                "text/csv; charset=utf-8",
                "event_title;web_gross_cents\nPublicado QA;2500"
            );
        if (path === "/organizer/sales-results") {
            const sample = {
                eventId: 2,
                title: "Publicado QA",
                startsAt: "2026-11-27T19:00:00-05:00",
                webGrossCents: 2500,
                externalCents: 2000,
                webNetCents: 1737,
                acquired: 4,
                capacity: 10,
                transferredCents: null,
                commissionCents: 100,
                processingCents: 163,
                confirmedRefundsCents: 700,
            };
            const all =
                claims.sub === "period-page@example.test"
                    ? paginationRecords.map(({ id }, index) => ({
                          ...sample,
                          eventId: id,
                          title: `Evento periodo ${index + 1}`,
                      }))
                    : [sample];
            const totalPages = Math.ceil(all.length / 10);
            const page = Math.min(Number(url.searchParams.get("page") ?? 0), totalPages - 1);
            const totals = Object.fromEntries(
                [
                    "webGrossCents",
                    "externalCents",
                    "webNetCents",
                    "acquired",
                    "capacity",
                    "transferredCents",
                    "commissionCents",
                    "processingCents",
                    "confirmedRefundsCents",
                ].map((field) => [field, all.reduce((sum, row) => sum + (row[field] ?? 0), 0)])
            );
            return send(200, {
                totals,
                months: [
                    {
                        month: url.searchParams.get("from"),
                        webGrossCents: totals.webGrossCents,
                        externalCents: totals.externalCents,
                    },
                ],
                events: all.slice(page * 10, (page + 1) * 10),
                page,
                totalEvents: all.length,
                totalPages,
            });
        }
        if (path === "/organizer/events/2/attendance-summary") return send(200, attendance);
        if (path === "/organizer/events/2/sales-summary")
            return send(200, {
                web: {
                    confirmedOrders: 1,
                    paidTickets: 2,
                    freeTickets: 0,
                    grossTicketSalesCents: 2500,
                    estimatedOrganizerNetCents: 1737,
                    blockedPaymentsCents: 200,
                    confirmedRefundsCents: 700,
                    pendingRefundsCents: 0,
                },
                door: { tickets: 2, amountCents: 2000 },
                ticketTypes: tickets.get(2).map((type) => ({
                    ...type,
                    quantityPaid: type.id === 20 ? 2 : 0,
                    quantityDoor: 1,
                    quantityAvailable: type.quantityTotal - (type.id === 20 ? 3 : 1),
                })),
            });
        if (path === "/organizer/events/2/payout")
            return send(200, {
                status: "PROCESSING_FEES_PENDING",
                estimatedWebNetCents: 1737,
                pendingRefundsCents: 0,
                accountLastFour: "4321",
                transferredCents: null,
                transferredAt: null,
                bankReference: null,
                notice: "Estimación de prueba",
                meeventFeeCents: 100,
                confirmedIzipayFeeCents: 0,
                estimatedIzipayFeeCents: 163,
                unreconciledWebOrders: 1,
                grossTicketSalesCents: 2500,
                confirmedRefundsCents: 700,
                retainedTicketSalesCents: 2000,
                earliestTransferAt: future(72),
            });
        if (path === "/organizer/events/2/check-in-staff" && request.method === "GET")
            return send(200, [...checkInStaff.values()]);
        if (path === "/organizer/events/2/check-in-staff/77" && request.method === "DELETE") {
            if (claims.role !== "ORGANIZER") return error(403, "Requiere organizador");
            checkInStaff.delete(77);
            return send(204);
        }
        if (path === "/organizer/check-in" && request.method === "POST") {
            const unknown = { status: "INVALID", attendee: null, usedAt: null, eventTitle: null };
            if (claims.role !== "ORGANIZER") return error(403, "Sin permiso de escaneo");
            if (claims.sub !== "qa@example.test" || body.qrCode !== ticket.qrCode)
                return send(404, unknown);
            if (scans.has(body.qrCode))
                return send(200, {
                    status: "ALREADY_USED",
                    attendee: null,
                    usedAt: "2026-11-27T10:00:00",
                    eventTitle: published.title,
                });
            scans.add(body.qrCode);
            return send(200, {
                status: "VALID",
                attendee: { fullName: "Comprador QA", ticketTypeName: "General QA" },
                usedAt: null,
                eventTitle: published.title,
            });
        }
        if (path === "/organizer/events/2/check-in" && request.method === "POST") {
            if (
                claims.sub !== "qa@example.test" &&
                !(claims.sub === "helper@example.test" && checkInStaff.has(77))
            )
                return error(403, "Sin permiso de escaneo");
            if (body.qrCode !== ticket.qrCode)
                return send(404, { status: "INVALID", attendee: null, usedAt: null });
            if (scans.has(body.qrCode))
                return send(200, {
                    status: "ALREADY_USED",
                    attendee: null,
                    usedAt: "2026-11-27T10:00:00",
                });
            scans.add(body.qrCode);
            return send(200, {
                status: "VALID",
                attendee: { fullName: "Comprador QA", ticketTypeName: "General QA" },
                usedAt: null,
            });
        }
        if (
            path === "/organizer/events/2/check-in/tickets/90/changes" &&
            request.method === "POST"
        ) {
            if (claims.role !== "ORGANIZER") return error(403, "Requiere organizador");
            doorTicketUsed = body.action === "ADMIT";
            return send(204);
        }
        if (path === "/organizer/events/2/door-list")
            return send(
                200,
                filterRecords([
                    {
                        id: 90,
                        orderNumber: ticket.orderNumber,
                        attendeeFullName: "Comprador QA",
                        ticketTypeName: ticket.ticketTypeName,
                        status: doorTicketUsed ? "USED" : "VALID",
                        usedAt: doorTicketUsed ? "2026-11-27T10:00:00" : null,
                        usedByUserId: doorTicketUsed ? 42 : null,
                        attended: doorTicketUsed,
                        refundStatus: null,
                    },
                    {
                        id: 91,
                        orderNumber: ticket.orderNumber,
                        attendeeFullName: "Acompañante QA",
                        ticketTypeName: ticket.ticketTypeName,
                        status: "CANCELLED",
                        usedAt: null,
                        usedByUserId: null,
                        attended: false,
                        refundStatus: null,
                    },
                    ...paginationRecords.map(({ id, orderNumber, name }) => ({
                        id,
                        orderNumber,
                        attendeeFullName: name,
                        ticketTypeName: "General QA",
                        status: "USED",
                        usedAt: "2026-11-27T10:00:00",
                        usedByUserId: 42,
                        attended: true,
                        refundStatus: null,
                    })),
                ])
            );
        if (path === "/organizer/events/2/orders" || path === "/organizer/events/2/orders.csv") {
            const csv = path.endsWith(".csv");
            const rows = filterRecords(
                [
                    {
                        orderNumber: ticket.orderNumber,
                        buyerFullName: "Comprador QA",
                        buyerEmail: "qa@example.test",
                        status: "PAID",
                        totalCents: 2000,
                        createdAt: future(-1),
                        refunds: [
                            {
                                id: 31,
                                kind: "TICKETS",
                                amountCents: 500,
                                status: "PENDING",
                                ticketCount: 1,
                                createdAt: future(-0.5),
                                confirmedAt: null,
                            },
                            {
                                id: 32,
                                kind: "TICKETS",
                                amountCents: 300,
                                status: "CONFIRMED",
                                ticketCount: 1,
                                createdAt: future(-1),
                                confirmedAt: future(-0.5),
                            },
                        ],
                    },
                    {
                        orderNumber: "QA-0002",
                        buyerFullName: "Compra asistida QA",
                        buyerEmail: "asistida@example.test",
                        status: "ASSISTED",
                        totalCents: 1400,
                        createdAt: future(-1),
                    },
                    {
                        orderNumber: "QA-0003",
                        buyerFullName: null,
                        buyerEmail: null,
                        status: "PENDING_VERIFICATION",
                        totalCents: 0,
                        createdAt: future(-1),
                        expiresAt: future(0.5),
                    },
                    {
                        orderNumber: "QA-0004",
                        buyerFullName: null,
                        buyerEmail: null,
                        status: "REFUNDED",
                        totalCents: 500,
                        createdAt: future(-2),
                        refunds: [
                            {
                                id: 33,
                                kind: "ORDER",
                                amountCents: 500,
                                status: "CONFIRMED",
                                ticketCount: 0,
                                createdAt: future(-1),
                                confirmedAt: future(-0.5),
                            },
                        ],
                    },
                    ...[...assistedReceipts.values()].map((sale) => ({
                        orderNumber: sale.orderNumber,
                        buyerFullName: sale.buyerFullName,
                        buyerEmail: sale.buyerEmail,
                        status: "ASSISTED",
                        totalCents: sale.amountCents,
                        createdAt: sale.recordedAt,
                    })),
                    ...paginationRecords.map(({ orderNumber, name }) => ({
                        orderNumber,
                        buyerFullName: name,
                        buyerEmail: null,
                        status: "PAID",
                        totalCents: 2000,
                        createdAt: future(-1),
                    })),
                ],
                !csv
            );
            return csv
                ? file(
                      "text/csv; charset=utf-8",
                      [
                          "order_number;status",
                          ...rows.content.map((row) => `${row.orderNumber};${row.status}`),
                      ].join("\n")
                  )
                : send(200, rows);
        }
        if (path === "/organizer/events/2/orders/activity") {
            return send(200, { reservations: 0, purchases: 1, externalTickets: 2 });
        }
        if (
            path === "/organizer/events/2/door-sales" ||
            path === "/organizer/events/2/door-sales/quick" ||
            path === "/organizer/events/2/door-sales/revenue"
        ) {
            if (request.method === "POST") {
                if (claims.role !== "ORGANIZER") return error(403, "Requiere organizador");
                const receipt = doorReceipts.get(body.requestId) ?? {
                    id: 10 + doorReceipts.size,
                    ...body,
                    recordedAt: future(0),
                    assisted: false,
                };
                doorReceipts.set(body.requestId, receipt);
                return send(201, receipt);
            }
            const sales = [
                {
                    id: 4,
                    ticketTypeId: 20,
                    quantity: 1,
                    amountCents: 1400,
                    recordedAt: "2026-11-27T21:00:00-05:00",
                    assisted: true,
                },
                {
                    id: 5,
                    ticketTypeId: 21,
                    quantity: 1,
                    amountCents: 600,
                    recordedAt: "2026-11-26T20:00:00-05:00",
                    assisted: false,
                },
                ...doorReceipts.values(),
                ...assistedReceipts.values(),
            ];
            if (path.endsWith("/revenue")) {
                if (claims.role !== "ORGANIZER") return error(403, "Requiere organizador");
                const byType = new Map();
                const byDay = new Map();
                const formatter = new Intl.DateTimeFormat("sv-SE", {
                    timeZone: "America/Lima",
                    dateStyle: "short",
                });
                for (const sale of sales) {
                    const day = formatter.format(new Date(sale.recordedAt));
                    byType.set(
                        sale.ticketTypeId,
                        (byType.get(sale.ticketTypeId) ?? 0) + sale.amountCents
                    );
                    byDay.set(day, (byDay.get(day) ?? 0) + sale.amountCents);
                }
                return send(200, {
                    byType: [...byType]
                        .sort((a, b) => b[1] - a[1])
                        .map(([ticketTypeId, amountCents]) => ({ ticketTypeId, amountCents })),
                    byDay: [...byDay]
                        .sort((a, b) => b[0].localeCompare(a[0]))
                        .map(([day, amountCents]) => ({ day, amountCents })),
                });
            }
            if (!path.endsWith("/quick")) return send(200, pageOf(sales));
            const quick = sales.filter((sale) => !sale.assisted);
            const number = Number(url.searchParams.get("page") ?? 0);
            const size = Number(url.searchParams.get("size") ?? 10);
            return send(200, {
                content: quick.slice(number * size, (number + 1) * size),
                page: {
                    number,
                    size,
                    totalElements: quick.length,
                    totalPages: Math.ceil(quick.length / size),
                },
            });
        }
        if (path === "/organizer/events/2/assisted-sales" && request.method === "POST") {
            if (claims.role !== "ORGANIZER") return error(403, "Requiere organizador");
            const id = 100 + assistedReceipts.size;
            const sale = assistedReceipts.get(body.requestId) ?? {
                ...body,
                id,
                orderNumber: `QA-NEW-${id}`,
                assisted: true,
                recordedAt: future(0),
                emailDeliveryStatus: "NOT_REQUESTED",
                omittedFormFields: [],
                tickets: [{ id: 1000 + id, status: "VALID", qrCode: ticket.qrCode }],
            };
            assistedReceipts.set(body.requestId, sale);
            return send(201, sale);
        }
        if (
            path === "/organizer/events/2/assisted-sales/4" ||
            path === "/organizer/events/2/assisted-sales/by-order/QA-0002"
        )
            return send(200, {
                id: 4,
                orderNumber: "QA-0002",
                buyerEmail: "asistida@example.test",
                quantity: 1,
                amountCents: 1400,
                emailDeliveryStatus: "RATE_LIMITED",
                omittedFormFields: [],
                tickets: [{ id: ticket.id, status: ticket.status, qrCode: ticket.qrCode }],
            });
        if (path.startsWith("/organizer/events/2/assisted-sales/")) {
            const id = Number(path.split("/").at(-1));
            const sale = [...assistedReceipts.values()].find((record) => record.id === id);
            if (sale)
                return claims.role === "ORGANIZER"
                    ? send(200, sale)
                    : error(403, "Requiere organizador");
        }
        if (/^\/organizer\/events\/\d+\/form-responses\/summary$/.test(path)) {
            const attended = url.searchParams.get("attendedOnly") === "true";
            return send(200, [
                {
                    schemaId: 2,
                    schemaVersion: 1,
                    key: "preference",
                    label: "Preferencia",
                    type: "select",
                    confirmedOrders: attended ? 1 : 2,
                    answeredOrders: attended ? 1 : 2,
                    optionCounts: attended ? { Taller: 1 } : { Taller: 1, Charla: 1 },
                },
            ]);
        }
        if (path === "/public/orders/verify") {
            const token = request.method === "POST" ? body?.token : url.searchParams.get("token");
            const match = token?.match(/^00000000-0000-4000-8000-00000000000([1-4])$/);
            if (!match) return error(400, "Enlace inválido");
            const orderNumber = `MEV-2026-00090${match[1]}`;
            const used = confirmedVerificationTokens.has(token);
            const status =
                match[1] === "2"
                    ? "EXPIRED"
                    : match[1] === "3"
                      ? "ORDER_UNAVAILABLE"
                      : used
                        ? "ALREADY_USED"
                        : "READY";
            if (request.method === "GET")
                return send(200, {
                    status,
                    canConfirm: status === "READY",
                    orderNumber,
                    eventTitle:
                        status === "ORDER_UNAVAILABLE"
                            ? "Título privado omitido QA"
                            : "Festival gratuito QA",
                });
            if (status === "EXPIRED") return error(410, "Enlace vencido");
            if (status === "ORDER_UNAVAILABLE") return error(409, "Reserva no disponible");
            if (used) return error(400, "Enlace ya usado");
            confirmedVerificationTokens.add(token);
            return send(200, { orderNumber, status: "PAID" });
        }
        const checkoutStatus = path.match(/^\/public\/payments\/(MEV-2026-\d+)\/status$/);
        if (checkoutStatus) {
            const order = checkoutOrders.get(checkoutStatus[1]);
            if (
                !order ||
                (request.headers["x-order-access"] !== "a".repeat(43) &&
                    !(
                        claims.sub &&
                        checkoutOwners.get(checkoutStatus[1]) === claims.sub &&
                        order.totalCents > 0
                    ))
            )
                return error(403, "Acceso de fixture requerido");
            return send(200, {
                ...order,
                summary:
                    url.searchParams.get("includeSummary") === "true" ? order.summary : undefined,
            });
        }
        if (path.startsWith("/__qa/paid/")) {
            const order = checkoutOrders.get(path.split("/").at(-1));
            if (!order) return error(404, "Fixture desconocida");
            order.status = "PAID";
            return send(200, order);
        }
        if (path === "/public/payments/init")
            return error(503, "Fixture: no se conecta a Izipay real");
        if (path === "/public/event-catalog/filters")
            return send(200, {
                categories: catalogDemo ? demoCategories : [{ slug: "musica", name: "Música" }],
                cities: [{ id: 1, name: "Lima" }],
                categoriesComplete: catalogDemo,
            });
        if (path === "/public/events") {
            const results = [...events.values()]
                .filter(
                    (event) =>
                        settingsFor(event.id).visibility === "PUBLIC" &&
                        event.status === "PUBLISHED" &&
                        !event.salesPaused
                )
                .map((event) => ({
                    slug: event.slug,
                    title: event.title,
                    adultsOnly: event.id === 2,
                    bannerUrl: event.bannerUrl,
                    startsAt: event.startsAt,
                    endsAt: event.endsAt,
                    timezone: event.timezone,
                    venueName: event.venueName,
                    city: { id: 1, name: "Lima" },
                    category: event.category ?? { slug: "musica", name: "Música" },
                    organizerName,
                    currency: "PEN",
                    priceFromCents: event.id === 7 ? null : (event.priceCents ?? 2550),
                    availability: event.id === 7 ? "SOLD_OUT" : "ON_SALE",
                }))
                .filter((event) => {
                    const q = url.searchParams.get("q")?.toLowerCase();
                    const availability = url.searchParams.get("availability");
                    const category = url.searchParams.get("category");
                    const city = url.searchParams.get("cityId");
                    const price = url.searchParams.get("price");
                    const from = url.searchParams.get("from");
                    const to = url.searchParams.get("to");
                    const min = url.searchParams.get("minPriceCents");
                    const max = url.searchParams.get("maxPriceCents");
                    const eventDate = demoLimaDate(new Date(event.startsAt));
                    return (
                        (!q || event.title.toLowerCase().includes(q)) &&
                        (!availability || event.availability === availability) &&
                        (!category || event.category.slug === category) &&
                        (!city || String(event.city.id) === city) &&
                        (price !== "FREE" || event.priceFromCents === 0) &&
                        (price !== "PAID" || event.priceFromCents > 0) &&
                        (!from || eventDate >= from) &&
                        (!to || eventDate <= to) &&
                        (min === null ||
                            (event.priceFromCents !== null &&
                                event.priceFromCents >= Number(min))) &&
                        (max === null ||
                            (event.priceFromCents !== null && event.priceFromCents <= Number(max)))
                    );
                });
            const page = Number(url.searchParams.get("page") ?? 0);
            const size = Number(url.searchParams.get("size") ?? 12);
            return send(200, {
                content: results.slice(page * size, (page + 1) * size),
                page: {
                    number: page,
                    size,
                    totalElements: results.length,
                    totalPages: Math.ceil(results.length / size),
                },
                supportsPriceRange: catalogDemo,
            });
        }
        const registration = path.match(/^\/public\/events\/([^/]+)\/register$/);
        if (registration && request.method === "POST") {
            const event = [...events.values()].find((e) => e.slug === registration[1]);
            if (
                event &&
                settingsFor(event.id).visibility === "INVITE_ONLY" &&
                (!invited.has(claims.sub) || claims.sub !== body?.buyerEmail)
            )
                return error(404, "No disponible");
            if (!event?.salesEnabled || !body?.captchaToken)
                return error(400, "Registro no disponible");
            const items = body.items.map((item) => {
                const ticket = tickets.get(event.id).find((t) => t.id === item.ticketTypeId);
                return {
                    id: item.ticketTypeId,
                    name: ticket?.name ?? "Entrada",
                    quantity: item.quantity,
                    unitPriceCents: ticket?.priceCents ?? 0,
                };
            });
            const total = items.reduce((sum, item) => sum + item.unitPriceCents * item.quantity, 0);
            const orderNumber = `MEV-2026-${String(100 + checkoutOrders.size).padStart(6, "0")}`;
            const order = {
                orderNumber,
                totalCents: total,
                expiresAt: future(0.5),
                status: total === 0 ? "PENDING_VERIFICATION" : "PENDING",
                fulfillmentBlocked: false,
            };
            checkoutOrders.set(orderNumber, {
                ...order,
                summary: {
                    event: {
                        slug: event.slug,
                        title: event.title,
                        bannerUrl: event.bannerUrl ?? null,
                        startsAt: event.startsAt ?? null,
                        location: event.venueName ?? null,
                    },
                    items,
                },
            });
            if (claims.sub) checkoutOwners.set(orderNumber, claims.sub);
            return send(200, { ...order, checkoutAccessToken: "a".repeat(43) });
        }
        if (path === "/public/legal/versions")
            return send(200, { legal_version: "mvp-1", organizer_legal_version: "mvp-1" });
        if (path === "/account/login-methods") return send(200, { enabledMethods: ["PASSWORD"] });
        if (path === "/auth/login") return send(200, { accessToken: fixtureToken() });
        if (
            request.method === "POST" &&
            (path === "/auth/register" || path === "/auth/organizer/register")
        ) {
            const organizer = path === "/auth/organizer/register";
            if (organizer && (!body?.account?.accepted_legal || !body.accepted_organizer_legal))
                return error(400, "Acepta las condiciones para registrarte");
            pendingAccount = {
                email: organizer ? body.account.email : body.email,
                role: organizer ? "ORGANIZER" : "ATTENDEE",
            };
            return send(201, "Cuenta de prueba pendiente de verificación.");
        }
        if (path === "/auth/verify-email" && pendingAccount)
            return send(200, {
                accessToken: fixtureToken(pendingAccount.role, pendingAccount.email),
            });
        if (path === "/auth/logout" && request.method === "POST") return send(204);
        if (path === "/organizer/me/payout-account") {
            if (claims.role !== "ORGANIZER") return error(403, "Requiere organizador");
            return send(200, {
                configured: true,
                lastFour: "5678",
                account: url.searchParams.get("reveal") === "true" ? "Banco QA 1234-5678" : null,
            });
        }
        if (path === "/organizer/me") {
            if (request.method === "PATCH") {
                review.proposedIdentity = { ...review.proposedIdentity, ...body };
                review.status = "NOT_SUBMITTED";
                review.canSubmit = true;
            }
            return send(200, profile);
        }
        if (path === "/organizer/me/review") {
            if (request.method === "POST") {
                review.status = "PENDING";
                review.canSubmit = false;
                review.canEditIdentity = false;
            }
            return send(request.method === "POST" ? 202 : 200, review);
        }
        if (path === "/organizer/events") {
            if (request.method === "POST") {
                const id = Math.max(...events.keys()) + 1;
                const event = { ...base, ...body, id, slug: `qa-new-${id}` };
                events.set(id, event);
                tickets.set(id, []);
                changes.set(id, []);
                return send(201, event);
            }
            const visibleEvents =
                claims.sub === "dashboard-checkin@example.test"
                    ? [
                          {
                              ...published,
                              startsAt: future(-0.5),
                              endsAt: future(1),
                              situation: "IN_PROGRESS",
                          },
                      ]
                    : claims.sub === "dashboard-finished@example.test"
                      ? [
                            {
                                ...published,
                                startsAt: future(-5),
                                endsAt: future(-2),
                                situation: "FINISHED",
                            },
                        ]
                      : claims.sub === "dashboard-draft@example.test"
                        ? [base]
                        : claims.sub === "dashboard-upcoming@example.test"
                          ? [published]
                          : claims.sub === "period-page@example.test"
                            ? paginationRecords.map(({ id }, index) => ({
                                  ...published,
                                  id,
                                  title: `Evento listado ${index + 1}`,
                              }))
                            : [...events.values()];
            const list = visibleEvents.filter(
                (e) =>
                    !e.deletedAt &&
                    (!url.searchParams.get("status") || e.status === url.searchParams.get("status"))
            );
            const page = Number(url.searchParams.get("page") ?? "0");
            const size = Number(url.searchParams.get("size") ?? "12");
            const [field, direction] = (url.searchParams.get("sort") ?? "").split(",");
            if (field === "id" || field === "startsAt" || field === "endsAt") {
                list.sort((left, right) => {
                    const a =
                        field === "id" ? left.id : left[field] ? Date.parse(left[field]) : Infinity;
                    const b =
                        field === "id"
                            ? right.id
                            : right[field]
                              ? Date.parse(right[field])
                              : Infinity;
                    return (
                        (a === b ? left.id - right.id : a < b ? -1 : 1) *
                        (direction === "desc" ? -1 : 1)
                    );
                });
            }
            return send(200, {
                content: list.slice(page * size, (page + 1) * size),
                page: {
                    size,
                    number: page,
                    totalElements: list.length,
                    totalPages: Math.ceil(list.length / size),
                },
            });
        }
        if (path.startsWith("/public/events/")) {
            const unlisted = path === "/public/events/qa-unlisted";
            const event = unlisted
                ? published
                : [...events.values()].find((e) => e.slug === path.split("/").at(-1));
            if (!event || event.deletedAt || !event.firstPublishedAt || !canSee(event, claims))
                return error(404, "No público");
            return send(200, {
                ...event,
                ...(unlisted ? { slug: "qa-unlisted", title: "Evento no listado QA" } : {}),
                visibility: unlisted ? "UNLISTED" : settingsFor(event.id).visibility,
                publicationStatus: event.status,
                startDate: event.startsAt,
                endDate: event.endsAt,
                location: catalogDemo
                    ? event.venueName + ", Lima"
                    : "Dirección anterior que debe ocultarse durante pausa",
                ticketTypes: tickets.get(event.id) ?? [],
                ...(event.id === 6
                    ? {
                          formSchemaJson: JSON.stringify([
                              {
                                  key: "grupo",
                                  label: "Tamaño del grupo",
                                  type: "number",
                                  required: true,
                                  minValue: 8,
                                  maxValue: 8,
                              },
                          ]),
                      }
                    : {}),
                organizerDisplayName: organizerName,
                organizerVerified: true,
                salesBlockReason: event.salesPaused ? "EVENT_UPDATE_PENDING" : null,
                availability:
                    event.id === 7 ? "SOLD_OUT" : event.salesEnabled ? "AVAILABLE" : "UNAVAILABLE",
            });
        }
        const match = path.match(/^\/organizer\/events\/(\d+)(.*)$/);
        if (!match) return error(404, "Fixture route not configured");
        const id = Number(match[1]);
        const suffix = match[2];
        const event = events.get(id);
        if (!event) return error(404, "Evento no encontrado");
        if (suffix === "/visibility") {
            if (claims.role !== "ORGANIZER") return error(403, "Acceso restringido");
            if (request.method === "PUT")
                visibility.set(id, { ...settingsFor(id), visibility: body.visibility });
            return send(200, settingsFor(id));
        }
        if (id === 6 && suffix.startsWith("/invitations")) {
            if (claims.role !== "ORGANIZER") return error(403, "Acceso restringido");
            if (request.method === "PUT") {
                const entry = invited.get(body.email) ?? {
                    id: ++inviteSequence,
                    email: body.email,
                    grantedAt: future(0),
                };
                Object.assign(entry, {
                    deliveryStatus: "REQUESTED",
                    deliveryRequestedAt: future(0),
                });
                invited.set(body.email, entry);
                return send(202, entry);
            }
            if (request.method === "DELETE") {
                for (const [email, entry] of invited)
                    if (String(entry.id) === suffix.split("/").at(-1)) invited.delete(email);
                return send(204);
            }
            const page = Number(url.searchParams.get("page") ?? "0");
            const size = Number(url.searchParams.get("size") ?? "20");
            const content = [...invited.values()].slice(page * size, (page + 1) * size);
            return send(200, {
                content,
                page: {
                    size,
                    number: page,
                    totalElements: invited.size,
                    totalPages: Math.ceil(invited.size / size),
                },
            });
        }
        if (!suffix) {
            if (request.method === "PATCH")
                Object.assign(event, body, { contentVersion: event.contentVersion + 1 });
            if (request.method === "DELETE") {
                event.deletedAt = new Date().toISOString();
                return send(204);
            }
            return send(200, event);
        }
        if (suffix === "/review")
            return send(200, {
                status: event.reviewStatus,
                reason: event.reviewReason,
                missingFields: event.startsAt ? [] : ["startsAt", "endsAt", "bannerUrl"],
                organizerApproved: true,
                editable: event.editable,
                firstPublishedAt: event.firstPublishedAt,
            });
        if (suffix === "/ticket-types") {
            if (request.method === "POST") {
                tickets.get(id).push({
                    ...tickets.get(2)[0],
                    ...body,
                    id: id * 10 + tickets.get(id).length + 1,
                    eventId: id,
                });
                return send(201, tickets.get(id).at(-1));
            }
            return send(200, tickets.get(id));
        }
        if (suffix.startsWith("/ticket-types/")) {
            const ticket = tickets.get(id).find((t) => t.id === Number(suffix.split("/")[2]));
            if (!ticket) return error(404, "Entrada no encontrada");
            if (suffix.endsWith("/deactivate")) {
                ticket.isActive = false;
                return send(204);
            }
            if (request.method === "DELETE") {
                tickets.set(
                    id,
                    tickets.get(id).filter((t) => t !== ticket)
                );
                return send(204);
            }
            Object.assign(ticket, body);
            return send(200, ticket);
        }
        if (suffix === "/form-schemas") {
            if (request.method === "POST") {
                forms.set(id, { id, version: (forms.get(id)?.version ?? 0) + 1, schemaJson: body });
                return send(201, forms.get(id));
            }
            return send(forms.has(id) ? 200 : 204, forms.get(id));
        }
        if (suffix === "/form-responses")
            return send(200, {
                content: [
                    {
                        orderNumber: "QA-0001",
                        orderStatus: "PAID",
                        schemaId: id,
                        schemaVersion: 1,
                        questions,
                        answers: { preference: "Taller" },
                        submittedAt: new Date().toISOString(),
                    },
                ],
                page: 0,
                size: 20,
                totalElements: 1,
                totalPages: 1,
            });
        if (suffix === "/changes") {
            if (request.method === "POST") {
                const change = {
                    id: changes.get(id).length + 1,
                    eventId: id,
                    sourceVersion: body.sourceVersion,
                    revision: 0,
                    status: "DRAFT",
                    essential: "address" in body.changes,
                    proposedData: body.changes,
                    reason: body.reason,
                    decisionReason: null,
                    submittedAt: null,
                    decidedAt: null,
                };
                changes.get(id).push(change);
                return send(201, change);
            }
            return send(200, changes.get(id));
        }
        if (suffix.startsWith("/changes/")) {
            const change = changes.get(id).find((c) => c.id === Number(suffix.split("/")[2]));
            if (!change) return error(404, "Cambio no encontrado");
            if (request.method === "DELETE") {
                change.status = "WITHDRAWN";
                event.salesPaused = false;
                return send(204);
            }
            change.status = "PENDING";
            event.salesPaused = change.essential;
            return send(202, change);
        }
        if (suffix === "/publish") {
            event.reviewStatus = "PENDING";
            response.writeHead(202);
            return response.end();
        }
        if (suffix === "/unpublish") {
            event.status = "DRAFT";
            return send(204);
        }
        if (suffix === "/cancel") {
            event.status = "CANCELLED";
            event.salesPaused = false;
            event.cancellationReason = body.reason;
            return send(204);
        }
        return error(404, "Fixture route not configured");
    });
    return { server, requests };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { server } = createWorkflowFixture({
        catalogDemo: process.env.MEEVENT_CATALOG_DEMO === "1",
    });
    server.listen(38431, "127.0.0.1", () =>
        console.log("Test-only API fixture: http://127.0.0.1:38431/api/v1")
    );
}
