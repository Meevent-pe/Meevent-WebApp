import assert from "node:assert/strict";
import { test } from "node:test";
import {
    registerSchema,
    googleRegisterSchema,
    passwordSchema,
    loginSchema,
    googleLoginSchema,
    verifyEmailSchema,
    resendVerificationSchema,
} from "../src/features/auth/schemas/auth.schemas.ts";

test("login rejects credentials outside the backend limits", () => {
    const email = "buyer@example.test";
    assert.equal(loginSchema.safeParse({ email, password: "é".repeat(36) }).success, true);
    assert.equal(loginSchema.safeParse({ email, password: "é".repeat(37) }).success, false);
    assert.equal(googleLoginSchema.safeParse({ credential: "a".repeat(8192) }).success, true);
    assert.equal(googleLoginSchema.safeParse({ credential: "a".repeat(8193) }).success, false);
});
import {
    organizerOnboardingSchema,
    organizerProfileSchema,
    latestOrganizerBirthDate,
} from "../src/features/organizer/schemas/organizer.schemas.ts";
import { organizerProfileDtoSchema } from "../src/features/organizer/schemas/organizer-api.schemas.ts";
import {
    toRegisterRequestDto,
    toGoogleLoginRequestDto,
} from "../src/features/auth/mappers/auth-request.mapper.ts";
import { toOnboardOrganizerRequestDto } from "../src/features/organizer/mappers/organizer-request.mapper.ts";
import { registrationHref, registrationJourney } from "../src/features/auth/lib/auth-navigation.ts";
import { readSessionClaims, isSessionExpired } from "../src/features/auth/lib/session-claims.ts";

const registration = {
    fullName: "Usuario Prueba",
    email: "Prueba@example.com",
    password: "Password1@",
    confirmPassword: "Password1@",
    birthDate: "",
    phoneNumber: "",
    acceptedLegal: true,
    legalVersion: "mvp-1",
    accountType: "ATTENDEE",
    acceptedOrganizerLegal: false,
    organizerLegalVersion: "mvp-1",
};
const profile = {
    legalName: "Usuario Prueba",
    displayName: "Eventos Prueba",
    dni: "12345678",
    birthDate: "1990-01-01",
    contactPhone: "+51912345678",
    ruc: "",
    bio: "",
};
const claims = {
    sub: "prueba@example.com",
    role: "ORGANIZER",
    auth_provider: "GOOGLE",
    auth_methods: ["PASSWORD", "GOOGLE"],
    token_type: "access",
    auth_version: 1,
    exp: Math.floor(Date.now() / 1000) + 3600,
};
const token = (payload) =>
    `${Buffer.from(JSON.stringify({ alg: "HS256" })).toString("base64url")}.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.signature`;

test("simple signup omits invented city, phone and birth date; carries versioned consent", () => {
    const dto = toRegisterRequestDto(registerSchema.parse(registration));
    assert.deepEqual(JSON.parse(JSON.stringify(dto)), {
        full_name: "Usuario Prueba",
        email: "prueba@example.com",
        password: "Password1@",
        accepted_legal: true,
        legal_version: "mvp-1",
    });
});
test("signup requires general acceptance and current version input", () => {
    assert.equal(
        registerSchema.safeParse({ ...registration, acceptedLegal: false }).success,
        false
    );
    assert.equal(registerSchema.safeParse({ ...registration, legalVersion: "" }).success, false);
});
test("organizer signup requires separate conditions, not initial profile data", () => {
    assert.equal(
        registerSchema.safeParse({ ...registration, accountType: "ORGANIZER" }).success,
        false
    );
    assert.equal(
        registerSchema.safeParse({
            ...registration,
            accountType: "ORGANIZER",
            acceptedOrganizerLegal: true,
        }).success,
        true
    );
});
test("password confirmation must match", () =>
    assert.equal(
        registerSchema.safeParse({ ...registration, confirmPassword: "Other1@pass" }).success,
        false
    ));
test("password limit is UTF-8 bytes, not characters", () => {
    assert.equal(passwordSchema.safeParse("Aa1@" + "é".repeat(34)).success, true);
    assert.equal(passwordSchema.safeParse("Aa1@" + "é".repeat(35)).success, false);
});
test("Google signup requires credential and explicit consent", () => {
    assert.equal(
        googleRegisterSchema.safeParse({ ...registration, credential: "google-proof" }).success,
        true
    );
    assert.equal(
        googleRegisterSchema.safeParse({
            ...registration,
            credential: "google-proof",
            acceptedLegal: false,
        }).success,
        false
    );
    assert.deepEqual(toGoogleLoginRequestDto({ credential: "google-proof" }), {
        id_token: "google-proof",
    });
});

test("verification accepts the email UUID, not the stored token hash", () => {
    assert.equal(
        verifyEmailSchema.safeParse({ token: "6cf1a84e-3b61-4b3b-a1b1-b27cd861f42a" }).success,
        true
    );
    assert.equal(
        verifyEmailSchema.safeParse({
            token: "6cf1a84e3b61ab3b21b1b27cd861f42aeabb8535cba7502acf0852ff27a6d17d",
        }).success,
        false
    );
});

test("resend form validates and normalizes the email without registration fields", () => {
    assert.deepEqual(resendVerificationSchema.parse({ email: "Prueba@example.com" }), {
        email: "prueba@example.com",
    });
    assert.equal(resendVerificationSchema.safeParse({ email: "" }).success, false);
});

test("Google organizer registration requires its own versioned consent", () => {
    const input = { ...registration, credential: "google-proof", accountType: "ORGANIZER" };
    assert.equal(googleRegisterSchema.safeParse(input).success, false);
    assert.equal(
        googleRegisterSchema.safeParse({ ...input, acceptedOrganizerLegal: true }).success,
        true
    );
    assert.equal(
        googleRegisterSchema.safeParse({
            ...input,
            acceptedOrganizerLegal: true,
            organizerLegalVersion: "",
        }).success,
        false
    );
});
test("attendee upgrade uses organizer legal contract without identity fields", () => {
    assert.deepEqual(
        toOnboardOrganizerRequestDto(
            organizerOnboardingSchema.parse({
                acceptedOrganizerLegal: true,
                organizerLegalVersion: "mvp-1",
            })
        ),
        { accepted_organizer_legal: true, organizer_legal_version: "mvp-1" }
    );
    assert.equal(
        organizerOnboardingSchema.safeParse({
            acceptedOrganizerLegal: false,
            organizerLegalVersion: "mvp-1",
        }).success,
        false
    );
});
test("profile completion accepts E.164, 8-digit DNI and optional RUC", () =>
    assert.equal(organizerProfileSchema.safeParse(profile).success, true));
test("profile completion rejects incomplete identity fields", () => {
    for (const field of ["legalName", "displayName", "dni", "birthDate", "contactPhone"])
        assert.equal(
            organizerProfileSchema.safeParse({ ...profile, [field]: "" }).success,
            false,
            field
        );
});
test("profile rejects minors, impossible dates and local-only phone numbers", () => {
    assert.equal(latestOrganizerBirthDate(new Date("2026-11-18T04:59:59Z")), "2008-11-17");
    assert.equal(latestOrganizerBirthDate(new Date("2026-11-18T05:00:00Z")), "2008-11-18");
    assert.equal(latestOrganizerBirthDate(new Date("2024-02-29T12:00:00Z")), "2006-02-28");
    assert.equal(
        organizerProfileSchema.safeParse({ ...profile, birthDate: latestOrganizerBirthDate() })
            .success,
        true
    );
    for (const birthDate of ["2020-01-01", "1990-02-30", "2100-01-01"])
        assert.equal(organizerProfileSchema.safeParse({ ...profile, birthDate }).success, false);
    assert.equal(
        organizerProfileSchema.safeParse({ ...profile, contactPhone: "912345678" }).success,
        false
    );
});
test("RUC matches backend length without imposing extra prefix rules", () => {
    assert.equal(
        organizerProfileSchema.safeParse({ ...profile, ruc: "99123456789" }).success,
        true
    );
    assert.equal(organizerProfileSchema.safeParse({ ...profile, ruc: "123" }).success, false);
});
test("incomplete organizer response parses nullable fields and readiness", () => {
    const dto = {
        id: 1,
        legalName: null,
        displayName: null,
        ruc: null,
        contactPhone: null,
        bio: null,
        logoUrl: null,
        verified: false,
        createdAt: "2026-10-01T00:00:00Z",
        dni: null,
        birthDate: null,
        profileComplete: false,
        missingFields: ["dni", "birthDate"],
    };
    assert.deepEqual(organizerProfileDtoSchema.parse(dto), dto);
});
test("session methods are independent from historical provider", () => {
    const session = readSessionClaims(token(claims));
    assert.equal(session.authProvider, "GOOGLE");
    assert.deepEqual(session.enabledMethods, ["PASSWORD", "GOOGLE"]);
    assert.equal(isSessionExpired(session), false);
});
test("refresh token and old malformed claims cannot create frontend sessions", () => {
    assert.throws(() => readSessionClaims(token({ ...claims, token_type: "refresh" })));
    assert.throws(() => readSessionClaims(token({ ...claims, auth_methods: undefined })));
    assert.equal(isSessionExpired({ ...readSessionClaims(token(claims)), expiresAt: 1 }), true);
});

test("registration keeps organizer and event entry points distinct", () => {
    assert.deepEqual(registrationJourney(undefined), { accountType: "ATTENDEE", next: undefined });
    assert.deepEqual(registrationJourney("/organizer/onboarding"), {
        accountType: "ORGANIZER",
        next: "/organizador/activacion",
    });
    assert.equal(
        registrationHref("/organizador/activacion"),
        "/registro?next=%2Forganizador%2Factivacion"
    );
    const next = "/eventos/prueba/inscripcion?entradas=3%3A1";
    assert.deepEqual(registrationJourney(next), { accountType: "ATTENDEE", next });
    assert.deepEqual(registrationJourney("https://example.test/organizador/activacion"), {
        accountType: "ATTENDEE",
        next: undefined,
    });
});
