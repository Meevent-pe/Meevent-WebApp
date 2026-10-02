import type { Metadata } from "next";

import { ForgotPasswordView } from "@/features/auth/components/forgot-password-view";

export const metadata: Metadata = {
    title: "Recuperar contraseña",
};

export default function ForgotPasswordPage() {
    return <ForgotPasswordView />;
}
