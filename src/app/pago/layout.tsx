export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <link
                rel="stylesheet"
                href="https://static.micuentaweb.pe/static/js/krypton-client/V4.0/ext/classic.css"
            />
            {children}
        </>
    );
}
