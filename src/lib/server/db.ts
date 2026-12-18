import "server-only"

import { PrismaPg } from "@prisma/adapter-pg"

import { PrismaClient } from "@/generated/prisma/client"
import { getDatabaseEnv } from "@/lib/server/env"

const SCHEMA_VERSION = "2026-12-18-v6-pet-image"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  schemaVersion?: string
}

if (globalForPrisma.schemaVersion !== SCHEMA_VERSION) {
  globalForPrisma.prisma = undefined
  globalForPrisma.schemaVersion = SCHEMA_VERSION
}

let prisma = globalForPrisma.prisma

function createPrismaClient() {
  const { DATABASE_URL } = getDatabaseEnv()
  const adapter = new PrismaPg({
    connectionString: DATABASE_URL,
    connectionTimeoutMillis: 5_000,
    max: 10,
    // Opening a connection to Neon (TLS + auth) costs ~650 ms versus ~100 ms
    // for a query, so keep idle connections around instead of pg's 10 s default.
    idleTimeoutMillis: 5 * 60_000,
    keepAlive: true,
  })

  return new PrismaClient({ adapter })
}

export function getPrisma() {
  if (!prisma || !("pet" in prisma)) {
    prisma = createPrismaClient()
    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = prisma
    }
  }

  return prisma
}
