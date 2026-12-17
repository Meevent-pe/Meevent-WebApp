import "server-only";

export const paidCheckoutEnabled =
    process.env.NODE_ENV !== "production" || process.env.MEEVENT_PAID_CHECKOUT_ENABLED === "true";
