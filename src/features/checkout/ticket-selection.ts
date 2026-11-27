export const orderTicketLimit = 10;

export function readTicketSelection(param: unknown) {
    if (
        typeof param !== "string" ||
        param.length > 200 ||
        !/^[1-9]\d{0,15}:(?:[1-9]|10)(?:,[1-9]\d{0,15}:(?:[1-9]|10)){0,9}$/.test(param)
    )
        return {};
    const pairs = param.split(",").map((item) => item.split(":").map(Number));
    if (
        new Set(pairs.map(([id]) => id)).size !== pairs.length ||
        pairs.some(([id]) => !Number.isSafeInteger(id)) ||
        pairs.reduce((total, [, quantity]) => total + quantity, 0) > orderTicketLimit
    )
        return {};
    return Object.fromEntries(pairs) as Record<number, number>;
}
