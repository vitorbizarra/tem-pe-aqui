type DatabaseError = { message?: string; code?: string; hint?: string | null };

const GENERIC = "Algo deu errado. Confira sua conexão e tente de novo.";

// SQLSTATEs raised by our functions with messages written for the user.
const USER_FACING_CODES = new Set(["22023", "P0001", "42501"]);

/**
 * Message to show for an error from a Supabase RPC or table call. Our SQL
 * functions raise Portuguese messages meant for the screen; anything else
 * (network, unexpected Postgres errors) becomes a generic message.
 */
export function plantErrorMessage(error: unknown): string {
  if (!error || typeof error !== "object") return GENERIC;
  const { message, code, hint } = error as DatabaseError;
  if (hint === "rate_limited" && message) return message;
  if (code === "PGRST301" || code === "PGRST303") return "Sua sessão expirou. Entre de novo para continuar.";
  if (code && USER_FACING_CODES.has(code) && message && !message.startsWith("new row violates")) {
    return message;
  }
  // Our own duplicate checks raise 23505 in Portuguese; Postgres' own unique
  // violations ("duplicate key value…") stay generic.
  if (code === "23505" && message && !message.startsWith("duplicate key")) return message;
  return GENERIC;
}

/** Message for a failed photo upload to Storage. */
export function uploadErrorMessage(error: unknown): string {
  const status = Number((error as { statusCode?: string | number } | null)?.statusCode);
  if (status === 403 || status === 400) {
    return "Não foi possível enviar a foto. Você pode ter atingido o limite de 20 fotos a cada 24 horas.";
  }
  if (status === 413) return "A foto é grande demais.";
  return "Não foi possível enviar a foto. Confira sua conexão e tente de novo.";
}
