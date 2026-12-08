"use client";

import { useEffect } from "react";

/**
 * Errors in the root layout. Replaces the whole document and does not get
 * the global CSS, so the few styles it needs are inline.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="pt-BR">
      <body
        style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#fbfaf6", color: "#1d2420" }}
      >
        <title>Algo deu errado · Tem Pé Aqui</title>
        <main style={{ maxWidth: "40rem", margin: "0 auto", padding: "2.5rem 1rem" }}>
          <h1 style={{ color: "#123519" }}>Algo deu errado</h1>
          <p role="alert">O site não carregou. Confira sua conexão e tente de novo.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              minHeight: "3rem",
              padding: "0 1.25rem",
              border: 0,
              borderRadius: "0.75rem",
              background: "#23642d",
              color: "#fff",
              fontSize: "1rem",
              fontWeight: 600,
            }}
          >
            Tentar de novo
          </button>
        </main>
      </body>
    </html>
  );
}
