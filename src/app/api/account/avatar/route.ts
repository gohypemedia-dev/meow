import { randomUUID } from "node:crypto"

import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3"
import { revalidatePath } from "next/cache"
import { NextResponse } from "next/server"

import { getCurrentUser } from "@/lib/server/dal/auth"
import { getPrisma } from "@/lib/server/db"
import { getR2Env } from "@/lib/server/env"
import { getR2Client } from "@/lib/server/r2"

// The browser shrinks the photo to 512px before sending, so real uploads are ~50 KB.
const MAX_BYTES = 2 * 1024 * 1024
const TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" }

/**
 * Uploads a photo to R2 for the signed-in customer: their profile photo, or,
 * with a `petId` field, the photo of one of their own cats.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Please log in again." }, { status: 401 })

  const form = await request.formData().catch(() => null)
  const file = form?.get("photo")
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a photo to upload." }, { status: 400 })
  const extension = TYPES[file.type]
  if (!extension) return NextResponse.json({ error: "Use a JPG, PNG or WebP photo." }, { status: 400 })
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "That photo is too large." }, { status: 400 })

  const petId = typeof form?.get("petId") === "string" ? String(form?.get("petId")) : null
  let pet: { id: string; image: string | null } | null = null
  if (petId) {
    pet = await getPrisma().pet.findFirst({ where: { id: petId, userId: user.id }, select: { id: true, image: true } })
    if (!pet) return NextResponse.json({ error: "That cat couldn't be found." }, { status: 404 })
  }

  let env: ReturnType<typeof getR2Env>
  try {
    env = getR2Env()
  } catch {
    return NextResponse.json({ error: "Photo uploads aren't set up yet." }, { status: 503 })
  }

  const publicBase = env.R2_PUBLIC_URL.replace(/\/$/, "")
  const prefix = pet ? `pets/${user.id}/` : `avatars/${user.id}/`
  const previous = pet ? pet.image : user.image
  const key = `${prefix}${randomUUID()}.${extension}`

  try {
    await getR2Client().send(
      new PutObjectCommand({
        Bucket: env.R2_BUCKET_NAME,
        Key: key,
        Body: Buffer.from(await file.arrayBuffer()),
        ContentType: file.type,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    )
    const image = `${publicBase}/${key}`
    if (pet) {
      await getPrisma().pet.update({ where: { id: pet.id }, data: { image } })
    } else {
      await getPrisma().user.update({ where: { id: user.id }, data: { image } })
    }

    // Remove the previous photo if it was one of ours.
    if (previous?.startsWith(`${publicBase}/${prefix}`)) {
      const oldKey = previous.slice(publicBase.length + 1)
      await getR2Client()
        .send(new DeleteObjectCommand({ Bucket: env.R2_BUCKET_NAME, Key: oldKey }))
        .catch((error) => console.warn("[account] old photo not removed", error))
    }

    revalidatePath("/account")
    return NextResponse.json({ image })
  } catch (error) {
    console.error("[account] avatar upload failed", error)
    return NextResponse.json({ error: "Your photo couldn't be uploaded. Try again." }, { status: 500 })
  }
}
