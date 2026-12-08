import type { Metadata, Viewport } from "next";
import { Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";

import { SiteHeader } from "@/components/layout/site-header";

import "./globals.css";

// Self-hosted at build time: browsers never request Google Fonts.
const display = Space_Grotesk({ subsets: ["latin"], display: "swap", variable: "--font-display" });

export const metadata: Metadata = {
  title: {
    default: "Tem Pé Aqui",
    template: "%s · Tem Pé Aqui",
  },
  description: "Encontre o pé de planta mais perto de você e cadastre os que você conhece.",
  applicationName: "Tem Pé Aqui",
};

export const viewport: Viewport = {
  themeColor: "#f1f7ec",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={display.variable}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#conteudo"
          className="btn btn-accent sr-only z-50 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Pular para o conteúdo
        </a>
        <SiteHeader />
        <main id="conteudo" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          {children}
        </main>
      </body>
    </html>
  );
}
