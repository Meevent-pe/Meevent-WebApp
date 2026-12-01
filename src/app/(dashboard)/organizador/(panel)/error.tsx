"use client";
import { Button } from "@/shared/components/ui/button";
export default function OrganizerError({ reset }: { reset: () => void }) {
    return (
        <section className="space-y-4 rounded-xl border bg-white p-5">
            <h1 className="text-xl font-semibold">No se pudo cargar el panel</h1>
            <p>Comprueba que la API esté disponible y que tu sesión siga vigente.</p>
            <Button onClick={reset}>Volver a intentar</Button>
        </section>
    );
}
