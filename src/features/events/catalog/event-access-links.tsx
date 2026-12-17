"use client";

import { useRouter } from "next/navigation";
import { Mutation } from "@/features/admissions/components/mutation";
import { logoutAction } from "@/features/auth/actions/auth.actions";

export function SwitchEventAccount({ loginHref }: { loginHref: string }) {
    const router = useRouter();
    return (
        <Mutation
            label="Cambiar de cuenta"
            success="Sesión cerrada."
            submit={async () => {
                const result = await logoutAction();
                if (!result.success) return { error: result.message };
                router.replace(loginHref);
                return {};
            }}
        />
    );
}
