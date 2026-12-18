"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { getCurrentUser } from "@/lib/server/dal/auth"
import { getPrisma } from "@/lib/server/db"

const profileSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80, "That name is too long."),
  phone: z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s-]/g, ""))
    .refine((value) => value === "" || /^\+?\d{7,15}$/.test(value), "Enter a valid phone number.")
    .transform((value) => value || null),
})

/** Saves the signed-in customer's own name and phone number. */
export async function updateProfileAction(input: unknown) {
  const user = await getCurrentUser()
  if (!user) return { success: false as const, message: "Please log in again." }

  const parsed = profileSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: parsed.error.issues[0]?.message ?? "Check your details and try again." }
  }

  try {
    await getPrisma().user.update({ where: { id: user.id }, data: parsed.data })
    revalidatePath("/account")
    return { success: true as const }
  } catch (error) {
    console.error("[account] profile update failed", error)
    return { success: false as const, message: "Your details couldn't be saved. Try again." }
  }
}
