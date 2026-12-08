import { z } from "zod";

export const MAX_OTHER_NAMES = 10;
export const MAX_DESCRIPTION = 1000;

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => (value === "" ? null : value));

/** "boldo-baiano, boldo do chile\nfalso boldo" → ["boldo-baiano", "boldo do chile", "falso boldo"] */
export function splitNames(value: string): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const raw of value.split(/[,;\n]/)) {
    const name = raw.trim().replace(/\s+/g, " ");
    const key = name.toLocaleLowerCase("pt-BR");
    if (name && !seen.has(key)) {
      seen.add(key);
      names.push(name);
    }
  }
  return names;
}

export const speciesSuggestionSchema = z.object({
  mainCommonName: z
    .string()
    .trim()
    .min(2, "Escreva o nome popular da planta.")
    .max(80, "O nome popular pode ter até 80 caracteres."),
  scientificName: optionalText(120, "O nome científico pode ter até 120 caracteres.").refine(
    (value) => value === null || value.length >= 3,
    "O nome científico parece curto demais.",
  ),
  otherNames: z
    .string()
    .transform(splitNames)
    .pipe(
      z
        .array(
          z
            .string()
            .min(2, "Cada nome precisa ter pelo menos 2 letras.")
            .max(80, "Cada nome pode ter até 80 caracteres."),
        )
        .max(MAX_OTHER_NAMES, `Escreva no máximo ${MAX_OTHER_NAMES} outros nomes.`),
    ),
  tagSlugs: z.array(z.string().regex(/^[a-z]+$/)),
  description: optionalText(MAX_DESCRIPTION, `A descrição pode ter até ${MAX_DESCRIPTION} caracteres.`),
});

export type SpeciesSuggestionInput = z.input<typeof speciesSuggestionSchema>;
export type SpeciesSuggestion = z.output<typeof speciesSuggestionSchema>;
