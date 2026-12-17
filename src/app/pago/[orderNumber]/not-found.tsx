import { CheckoutUnavailable } from "@/features/checkout/checkout-unavailable";

export default function MissingCheckout() {
    return (
        <CheckoutUnavailable
            title="No encontramos esta compra"
            description="Verifica el enlace de tu reserva y ábrelo en el mismo navegador donde la hiciste."
        />
    );
}
