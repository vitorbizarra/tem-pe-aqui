/** Name, pitch and public address used in titles and link previews. */
export const SITE_NAME = "Tem Pé Aqui";

export const SITE_TITLE = "Tem Pé Aqui: ache o pé de planta mais perto de você";

export const SITE_DESCRIPTION =
  "Mapa colaborativo e gratuito de plantas: ache o pé de arruda, boldo, pitanga, ora-pro-nóbis e outras plantas perto de você, ou cadastre os que você conhece.";

/**
 * Absolute origin for link previews. On Vercel it is the production domain
 * (a system environment variable, set at build time); locally, the dev server.
 */
export const SITE_URL = new URL(
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000",
);

/**
 * Metadata for a page with its own title and description. The page's openGraph
 * and twitter objects replace the layout's, so the shared fields are repeated.
 */
export function pageShareMetadata(title: string, description: string, path: string) {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", locale: "pt_BR", siteName: SITE_NAME, title, description, url: path },
    twitter: { card: "summary_large_image", title, description },
  } as const;
}
