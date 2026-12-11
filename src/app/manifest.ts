import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Tem Pé Aqui",
    short_name: "Tem Pé Aqui",
    description: "Encontre o pé de planta mais perto de você e cadastre os que você conhece.",
    lang: "pt-BR",
    start_url: "/mapa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f1f7ec",
    theme_color: "#f1f7ec",
    categories: ["lifestyle", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
