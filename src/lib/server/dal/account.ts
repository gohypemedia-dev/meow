import "server-only"

import type { AccountProfile } from "@/lib/account"
import { formatOrderReference } from "@/lib/checkout-rules"
import type { CurrentUser } from "@/lib/server/dal/auth"
import { getPrisma } from "@/lib/server/db"

/** Everything the customer profile shows, for the signed-in user only. */
export async function getAccountProfile(user: CurrentUser): Promise<AccountProfile> {
  const prisma = getPrisma()

  const [profile, rawOrders, rawPets] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: { emailVerified: true, createdAt: true },
    }),
    // Orders placed while signed in, plus guest orders made with the same email.
    prisma.order.findMany({
      where: {
        OR: [{ userId: user.id }, { email: { equals: user.email, mode: "insensitive" } }],
      },
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.pet.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
  ])

  return {
    user: {
      name: user.name,
      email: user.email,
      phone: user.phone ?? null,
      image: user.image,
      isStaff: user.role === "ADMIN" || user.role === "SUB_ADMIN",
      verified: profile?.emailVerified ?? false,
      memberSince: (profile?.createdAt ?? new Date()).toISOString(),
    },
    orders: rawOrders.map((order) => ({
      id: order.id,
      number: order.number,
      reference: formatOrderReference(order.number),
      status: order.status,
      total: Number(order.total),
      createdAt: order.createdAt.toISOString(),
      items: order.items.map((item) => ({
        id: item.id,
        title: item.title,
        quantity: item.quantity,
        total: Number(item.total),
      })),
    })),
    pets: rawPets.map((pet) => ({
      id: pet.id,
      name: pet.name,
      breed: pet.breed,
      gender: pet.gender === "MALE" || pet.gender === "FEMALE" ? pet.gender : null,
      birthday: pet.birthday ? pet.birthday.toISOString().slice(0, 10) : null,
      weightKg: pet.weightKg ? Number(pet.weightKg) : null,
      notes: pet.notes,
      image: pet.image,
    })),
  }
}
