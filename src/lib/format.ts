const kmOneDecimal = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const kmInteger = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** Human distance in Portuguese: "80 m", "1,2 km", "15 km". */
export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return "";
  if (meters < 1000) {
    const rounded = Math.max(10, Math.round(meters / 10) * 10);
    return rounded >= 1000 ? "1,0 km" : `${rounded} m`;
  }
  const km = meters / 1000;
  return km < 10 ? `${kmOneDecimal.format(km)} km` : `${kmInteger.format(km)} km`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Confirmado hoje", "Confirmado ontem", "Confirmado há 12 dias", "Confirmado há 3 meses". */
export function formatLastConfirmed(confirmedAt: string | Date, now: Date = new Date()): string {
  const date = typeof confirmedAt === "string" ? new Date(confirmedAt) : confirmedAt;
  if (Number.isNaN(date.getTime())) return "";

  const days = Math.max(0, Math.floor((now.getTime() - date.getTime()) / DAY_MS));
  if (days === 0) return "Confirmado hoje";
  if (days === 1) return "Confirmado ontem";
  if (days < 60) return `Confirmado há ${days} dias`;

  const months = Math.floor(days / 30);
  if (months < 12) return `Confirmado há ${months} meses`;
  return "Confirmado há mais de um ano";
}

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

/** "7 de dez. de 2026", in Brasília time (the server runs in UTC). */
export function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? "" : dateFormat.format(date);
}
