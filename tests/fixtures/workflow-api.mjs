// Explicit test-only HTTP fixture. Never start this as the application backend.
import { createServer } from "node:http";
import { createHmac } from "node:crypto";
import { pathToFileURL } from "node:url";

export function fixtureToken() {
    const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
    const unsigned = `${encode({ alg: "HS256" })}.${encode({ sub: "qa@example.test", role: "ORGANIZER", auth_provider: "LOCAL", exp: Math.floor(Date.now() / 1000) + 3600, token_type: "access", auth_version: 1, auth_methods: ["PASSWORD"] })}`;
    return `${unsigned}.${createHmac("sha256", "fixture-only-not-a-real-key").update(unsigned).digest("base64url")}`;
}
export function createWorkflowFixture() {
    const requests = [];
    const checkoutOrders = new Map();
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
    const identity = {
        legalName: "Responsable QA",
        displayName: "Organización QA",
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
        proposedIdentity: { ...identity },
    };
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
                name: "General QA",
                description: "Entrada QA",
                priceCents: 2550,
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
                salesStatus: "ON_SALE",
                isActive: true,
            },
        ]);
        forms.set(id, { id, version: 1, schemaJson: questions });
        changes.set(id, []);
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
            body: path === "/auth/login" ? undefined : body,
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
        const checkoutStatus = path.match(/^\/public\/payments\/(MEV-2026-\d+)\/status$/);
        if (checkoutStatus) {
            const order = checkoutOrders.get(checkoutStatus[1]);
            if (!order || request.headers["x-order-access"] !== "a".repeat(43))
                return error(403, "Acceso de fixture requerido");
            return send(200, order);
        }
        if (path.startsWith("/__qa/paid/")) {
            const order = checkoutOrders.get(path.split("/").at(-1));
            if (!order) return error(404, "Fixture desconocida");
            order.status = "PAID";
            return send(200, order);
        }
        if (path === "/public/payments/init")
            return error(503, "Fixture: no se conecta a Izipay real");
        const registration = path.match(/^\/public\/events\/([^/]+)\/register$/);
        if (registration && request.method === "POST") {
            const event = [...events.values()].find((e) => e.slug === registration[1]);
            if (!event?.salesEnabled || !body?.captchaToken)
                return error(400, "Registro no disponible");
            const total = body.items.reduce(
                (sum, item) =>
                    sum +
                    (tickets.get(event.id).find((t) => t.id === item.ticketTypeId)?.priceCents ??
                        0) *
                        item.quantity,
                0
            );
            const orderNumber = `MEV-2026-${String(100 + checkoutOrders.size).padStart(6, "0")}`;
            const order = {
                orderNumber,
                totalCents: total,
                expiresAt: future(0.5),
                status: total === 0 ? "PENDING_VERIFICATION" : "PENDING",
                fulfillmentBlocked: false,
            };
            checkoutOrders.set(orderNumber, order);
            return send(200, { ...order, checkoutAccessToken: "a".repeat(43) });
        }
        if (path === "/public/legal/versions")
            return send(200, { legal_version: "mvp-1", organizer_legal_version: "mvp-1" });
        if (path === "/auth/login") return send(200, { accessToken: fixtureToken() });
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
            const list = [...events.values()].filter(
                (e) =>
                    !e.deletedAt &&
                    (!url.searchParams.get("status") || e.status === url.searchParams.get("status"))
            );
            return send(200, {
                content: list,
                page: { size: 12, number: 0, totalElements: list.length, totalPages: 1 },
            });
        }
        if (path.startsWith("/public/events/")) {
            const event = [...events.values()].find((e) => e.slug === path.split("/").at(-1));
            if (!event || event.deletedAt || !event.firstPublishedAt)
                return error(404, "No público");
            return send(200, {
                ...event,
                publicationStatus: event.status,
                startDate: event.startsAt,
                endDate: event.endsAt,
                location: "Dirección anterior que debe ocultarse durante pausa",
                ticketTypes: tickets.get(event.id) ?? [],
                organizerDisplayName: "Organización QA",
                organizerVerified: true,
                salesBlockReason: event.salesPaused ? "EVENT_UPDATE_PENDING" : null,
                availability: event.salesEnabled ? "AVAILABLE" : "UNAVAILABLE",
            });
        }
        const match = path.match(/^\/organizer\/events\/(\d+)(.*)$/);
        if (!match) return error(404, "Fixture route not configured");
        const id = Number(match[1]);
        const suffix = match[2];
        const event = events.get(id);
        if (!event) return error(404, "Evento no encontrado");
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
            return send(202);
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
    const { server } = createWorkflowFixture();
    server.listen(38431, "127.0.0.1", () =>
        console.log("Test-only API fixture: http://127.0.0.1:38431/api/v1")
    );
}
