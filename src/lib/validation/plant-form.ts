import { z } from "zod";

export const MAX_PHOTOS = 3;
export const MAX_NOTES = 500;

export const precisionSchema = z.enum(["exact", "approximate"]);
export type Precision = z.infer<typeof precisionSchema>;

const notesSchema = z
  .string()
  .trim()
  .max(MAX_NOTES, `As observações podem ter até ${MAX_NOTES} caracteres.`)
  .transform((value) => (value === "" ? null : value));

export const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

/** Fields shared by registration and editing. */
export const plantDetailsSchema = z.object({
  location: locationSchema,
  precision: precisionSchema,
  isPrivateProperty: z.boolean(),
  notes: notesSchema,
});

export const newPlantSchema = plantDetailsSchema.extend({
  speciesId: z.uuid("Escolha a planta."),
  photoCount: z
    .number()
    .int()
    .min(1, "Adicione pelo menos uma foto.")
    .max(MAX_PHOTOS, `Adicione no máximo ${MAX_PHOTOS} fotos.`),
});

export type PlantDetails = z.output<typeof plantDetailsSchema>;
export type NewPlant = z.output<typeof newPlantSchema>;

/** First validation message, ready to show to the user. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Confira os dados do cadastro.";
}
