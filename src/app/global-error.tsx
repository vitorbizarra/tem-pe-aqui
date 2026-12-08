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
        style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#fff6e0", color: "#121212" }}
      >
        <title>Algo deu errado · Tem Pé Aqui</title>
        <main style={{ maxWidth: "40rem", margin: "0 auto", padding: "2.5rem 1rem" }}>
          <h1>Algo deu errado</h1>
          <p role="alert">O site não carregou. Confira sua conexão e tente de novo.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              minHeight: "3rem",
              padding: "0 1.25rem",
              border: "3px solid #121212",
              borderRadius: "0.5rem",
              boxShadow: "4px 4px 0 #121212",
              background: "#6fdc8c",
              color: "#121212",
              fontSize: "1rem",
              fontWeight: 700,
            }}
          >
            Tentar de novo
          </button>
        </main>
      </body>
    </html>
  );
}
