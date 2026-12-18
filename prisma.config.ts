import { config } from "dotenv"
config({ path: [".env.local", ".env"], quiet: true })

import { defineConfig } from "prisma/config"

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Prisma CLI (migrations) uses Neon's direct connection; the app itself
    // connects with the pooled DATABASE_URL (see src/lib/server/db.ts).
    // The placeholder only lets `prisma generate` run where no URL is set.
    url:
      process.env.DIRECT_URL ??
      process.env.DATABASE_URL ??
      "postgresql://localhost:5432/meowganics",
  },
})
