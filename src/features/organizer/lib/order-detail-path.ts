export function assistedOrderHref(eventId: number, orderNumber: string, saleId: number) {
    const query = new URLSearchParams({
        search: orderNumber,
        vista: "asistidas",
        pedido: orderNumber,
        venta: String(saleId),
    });
    return `/organizador/eventos/${eventId}/pedidos?${query}#lista-de-pedidos`;
}
