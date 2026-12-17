import assert from "node:assert/strict";
import { test } from "node:test";
import { fixtureToken } from "./fixtures/workflow-api.mjs";

const base = process.env.WORKFLOW_PREVIEW_URL;
if (base && !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base))
    throw new Error("Local fixture preview required");
const options = { skip: !base };
const link = (suffix) =>
    `${base}/pedidos/verificar?token=00000000-0000-4000-8000-00000000000${suffix}`;

test("successful account verification survives the re-render after its token cookie is cleared", options, async () => {
    const id = "5805de8c-2d38-4ad9-a860-1dd046093030";
    const path = `${base}/verificar-correo?solicitud=${id}`;
    const receipt = `meevent_verified_link=${id}.`;
    const anonymous = await fetch(path, { headers: { Cookie: receipt } });
    assert.match(await anonymous.text(), /Enlace inválido/);

    const session = fixtureToken("ATTENDEE", "demo@example.test");
    const verified = await fetch(path, {
        headers: { Cookie: `${receipt}; __Host-meevent_session=${session}; meevent_session=${session}` },
    });
    const html = await verified.text();
    assert.match(html, /Tu cuenta ha sido verificada/);
    assert.doesNotMatch(html, /Enlace inválido/);
});

test(
    "auth links exchange the token for a private, route-scoped cookie before rendering",
    options,
    async () => {
        const token = "5805de8c-2d38-4ad9-a860-1dd046093030";
        for (const [legacyPath, path, text] of [
            ["/reset-password", "/restablecer-contrasena", /Confirmar nueva contraseña/],
            ["/verify-email", "/verificar-correo", /Validando correo/],
        ]) {
            for (const entry of [legacyPath, path]) {
                const response = await fetch(`${base}${entry}?token=${token}`, {
                    redirect: "manual",
                });
                assert.equal(response.status, 303);
                const target = new URL(response.headers.get("location"), base);
                assert.equal(target.pathname, path);
                assert.doesNotMatch(target.href, new RegExp(token));
                assert.ok(target.searchParams.get("solicitud"));
                const cookie = response.headers.get("set-cookie");
                assert.ok(cookie.includes(`Path=${path}`));
                assert.match(cookie, /HttpOnly/i);
                assert.match(cookie, /Secure/i);
                const page = await fetch(target, { headers: { Cookie: cookie.split(";")[0] } });
                assert.equal(page.status, 200);
                assert.match(page.headers.get("cache-control"), /no-store/);
                assert.equal(page.headers.get("referrer-policy"), "no-referrer");
                const html = await page.text();
                assert.match(html, text);
                assert.doesNotMatch(html, new RegExp(token));
                assert.doesNotMatch(html, /accounts\.google\.com\/gsi\/client/);
            assert.doesNotMatch(await (await fetch(target)).text(), text);
            }
        }
    }
);

test(
    "production blocks diagnosis and the mock worker and protects checkout headers",
    options,
    async () => {
        for (const path of ["/vista-previa-acceso", "/mockServiceWorker.js"]) {
            const response = await fetch(base + path);
            assert.equal(response.status, 404);
        }
        const response = await fetch(base + "/pago/ABC-123");
        assert.equal(response.headers.get("x-frame-options"), "DENY");
        assert.match(response.headers.get("content-security-policy"), /frame-ancestors 'none'/);
        assert.match(response.headers.get("cache-control"), /no-store/);
        assert.match(response.headers.get("strict-transport-security"), /max-age=63072000/);
    }
);

async function openLink(suffix) {
    const redirect = await fetch(link(suffix), { redirect: "manual" });
    assert.equal(redirect.status, 303);
    assert.equal(redirect.headers.get("referrer-policy"), "no-referrer");
    const target = new URL(redirect.headers.get("location"), base);
    assert.equal(target.searchParams.has("token"), false);
    const cookie = redirect.headers.get("set-cookie");
    assert.match(cookie, /HttpOnly/i);
    return fetch(target, { headers: { Cookie: cookie.split(";")[0] } });
}

test(
    "old verification links reach the Spanish route without forwarding the token",
    options,
    async () => {
        const legacy = link(1).replace("/pedidos/verificar", "/orders/verify");
        const response = await fetch(legacy, { redirect: "manual" });
        assert.equal(response.status, 303);
        const target = new URL(response.headers.get("location"), base);
        assert.equal(target.pathname, "/pedidos/verificar");
        assert.equal(target.searchParams.has("token"), false);
        assert.match(response.headers.get("set-cookie"), /Path=\/pedidos\/verificar/i);
    }
);

test(
    "opening a free-order link is private and keeps its confirmation action available",
    options,
    async () => {
        for (let attempt = 0; attempt < 2; attempt++) {
            const page = await openLink(1);
            assert.equal(page.status, 200);
            assert.match(page.headers.get("cache-control"), /no-store/);
            assert.equal(page.headers.get("referrer-policy"), "no-referrer");
            assert.match(page.headers.get("x-robots-tag"), /noindex/);
            const html = await page.text();
            assert.match(html, /Confirmar inscripción/);
            assert.match(html, /Festival gratuito QA/);
            assert.doesNotMatch(html, /00000000-0000-4000-8000-000000000001/);
        }
    }
);

test(
    "expired and unavailable links have no confirmation and suppress private event metadata",
    options,
    async () => {
        for (const [id, message] of [
            [2, /El enlace venció/],
            [3, /La reserva ya no está disponible/],
        ]) {
            const page = await openLink(id);
            const html = await page.text();
            assert.match(html, message);
            assert.doesNotMatch(
                html,
                /Confirmar inscripción|Título privado omitido QA|Festival gratuito QA/
            );
        }
    }
);
