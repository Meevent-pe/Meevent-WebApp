"use client";

import AppError from "./error";

export default function GlobalError({ reset }: { reset: () => void }) {
    return (
        <html lang="es">
            <body>
                <AppError reset={reset} />
            </body>
        </html>
    );
}
