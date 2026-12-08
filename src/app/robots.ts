import type { MetadataRoute } from "next";

/** Public pages may be indexed; personal and admin pages may not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/meus-pes", "/cadastrar", "/sugerir-especie", "/entrar", "/auth/"],
    },
  };
}
