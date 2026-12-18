import { z } from "zod"

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable()
    .optional()

export const petInputSchema = z.object({
  id: z.string().trim().min(1).max(40).optional(),
  name: z.string().trim().min(1, "Enter your cat's name.").max(60),
  breed: optionalText(80),
  gender: z.enum(["MALE", "FEMALE"]).nullable().optional(),
  /** yyyy-mm-dd from a date input; empty = not given. */
  birthday: z
    .string()
    .trim()
    .transform((value) => value || null)
    .nullable()
    .optional()
    .refine((value) => {
      if (!value) return true
      const date = new Date(`${value}T00:00:00Z`)
      return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.getTime() <= Date.now()
    }, "Enter a birthday that isn't in the future."),
  weightKg: z
    .union([z.number(), z.string().trim()])
    .transform((value) => (value === "" ? null : Number(value)))
    .nullable()
    .optional()
    .refine((value) => value == null || (Number.isFinite(value) && value > 0 && value < 50), "Enter a weight between 0 and 50 kg."),
  notes: optionalText(500),
})

export type PetInput = z.input<typeof petInputSchema>
