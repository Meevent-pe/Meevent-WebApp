"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/shared/components/ui/button";

export default function AppError({ reset }: { reset: () => void }) {
    return (
        <main
            id="contenido-principal"
            className="mx-auto grid min-h-[60dvh] max-w-lg content-center gap-4 px-6"
        >
            <h1 className="text-2xl font-semibold">No pudimos abrir esta página</h1>
            <p>Intenta nuevamente en unos momentos.</p>
            <div className="flex flex-wrap gap-3">
                <Button onClick={reset}>Reintentar</Button>
                <Link href="/" className={buttonVariants({ variant: "outline" })}>
                    Volver al inicio
                </Link>
            </div>
        </main>
    );
}
