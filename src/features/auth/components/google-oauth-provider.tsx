"use client";

import Script from "next/script";
import { createContext, useContext, useState, type ReactNode } from "react";

const GoogleOAuthContext = createContext(false);

export function GoogleOAuthProvider({ children }: { children: ReactNode }) {
    const [ready, setReady] = useState(false);

    return (
        <GoogleOAuthContext.Provider value={ready}>
            <Script
                id="google-identity-sdk"
                src="https://accounts.google.com/gsi/client"
                strategy="afterInteractive"
                onReady={() => setReady(Boolean(window.google?.accounts?.id))}
                onError={() => setReady(false)}
            />
            {children}
        </GoogleOAuthContext.Provider>
    );
}

export function useGoogleOAuthReady() {
    return useContext(GoogleOAuthContext);
}
