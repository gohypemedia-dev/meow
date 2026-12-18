"use server"

import { revalidatePath } from "next/cache"
import { after } from "next/server"
import { z } from "zod"

import { getCurrentUser } from "@/lib/server/dal/auth"
import { getPrisma } from "@/lib/server/db"
import { notifyPetSaved } from "@/lib/server/notifications"
import { petInputSchema } from "@/lib/validations/pet"

const MAX_PETS = 10

function firstIssue(error: z.ZodError) {
  const flat = z.flattenError(error)
  return flat.formErrors[0] ?? Object.values(flat.fieldErrors).flat().find(Boolean)
}

/** Adds a pet, or updates one of the signed-in customer's own pets. */
export async function savePetAction(input: unknown) {
  const user = await getCurrentUser()
  if (!user) return { success: false as const, message: "Please log in again." }

  const parsed = petInputSchema.safeParse(input)
  if (!parsed.success) {
    return { success: false as const, message: firstIssue(parsed.error) ?? "Check the details and try again." }
  }
  const { id, birthday, ...rest } = parsed.data
  const data = {
    name: rest.name,
    breed: rest.breed ?? null,
    gender: rest.gender ?? null,
    birthday: birthday ? new Date(`${birthday}T00:00:00Z`) : null,
    weightKg: rest.weightKg ?? null,
    notes: rest.notes ?? null,
  }

  try {
    const prisma = getPrisma()
    if (id) {
      // updateMany scoped to the user: nobody can edit another customer's pet.
      const result = await prisma.pet.updateMany({ where: { id, userId: user.id }, data })
      if (result.count === 0) return { success: false as const, message: "That pet couldn't be found." }
      after(() => notifyPetSaved({ userId: user.id, petId: id, isNew: false }))
      revalidatePath("/account")
      return { success: true as const, id }
    } else {
      const count = await prisma.pet.count({ where: { userId: user.id } })
      if (count >= MAX_PETS) return { success: false as const, message: `You can add up to ${MAX_PETS} pets.` }
      const created = await prisma.pet.create({ data: { ...data, userId: user.id }, select: { id: true } })
      after(() => notifyPetSaved({ userId: user.id, petId: created.id, isNew: true }))
      revalidatePath("/account")
      return { success: true as const, id: created.id }
    }
  } catch (error) {
    console.error("[pets] save failed", error)
    return { success: false as const, message: "Your pet's details couldn't be saved. Try again." }
  }
}

export async function deletePetAction(input: { id: unknown }) {
  const user = await getCurrentUser()
  if (!user) return { success: false as const, message: "Please log in again." }
  const id = z.string().trim().min(1).max(40).safeParse(input.id)
  if (!id.success) return { success: false as const, message: "That pet couldn't be found." }

  try {
    await getPrisma().pet.deleteMany({ where: { id: id.data, userId: user.id } })
    revalidatePath("/account")
    return { success: true as const }
  } catch (error) {
    console.error("[pets] delete failed", error)
    return { success: false as const, message: "The pet couldn't be removed. Try again." }
  }
}
