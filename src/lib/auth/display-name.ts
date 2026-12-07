/** First word of a person's name, for compact UI. Falls back when empty. */
export function displayFirstName(fullName: unknown, fallback = "Você"): string {
  if (typeof fullName !== "string") return fallback;
  const first = fullName.trim().split(/\s+/)[0];
  return first ? first.slice(0, 24) : fallback;
}

/** Single uppercase initial for an avatar placeholder. */
export function initialOf(name: string): string {
  return (name.trim()[0] ?? "?").toLocaleUpperCase("pt-BR");
}
