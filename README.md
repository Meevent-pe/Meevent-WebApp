This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Meevent authentication frontend

Start at `/iniciar-sesion` or `/registro`. Account settings live at `/cuenta/ajustes`; attendees can activate an organizer profile from there. See [Meevent UI implementation](docs/auth-meevent-ui.md) and [backend setup and functional scenarios](docs/auth-mvp-functional-preview.md). `/vista-previa-acceso` está disponible en desarrollo.

## Getting Started

Checkout and Izipay Mi Cuenta Web REST V4 setup: [payment integration](docs/izipay-checkout.md).

Organizer events, entry configuration, event questions and review workflows are documented in [API workflows](docs/api-workflows.md).

La configuración de SEO, consentimiento, Cloudinary, Turnstile y reclamaciones está en la [guía del sitio público](docs/public-site.md).

## Variables de entorno

Copia [`.env.example`](.env.example) a `.env.local` y mantén ahí toda la configuración local. En Vercel, usa la misma plantilla para cargar las claves del entorno. `API_URL` debe terminar en `/api/v1`. Guarda `CLOUDINARY_API_SECRET` como secreto.

## Desarrollo local

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```


Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
