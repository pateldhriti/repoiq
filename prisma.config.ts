
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

if (!process.env.VERCEL) {
  config({ path: ".env.local" });
  config();
}

const prismaCliDatabaseUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

if (process.env.VERCEL && !process.env.DIRECT_URL) {
  throw new Error(
    "DIRECT_URL is required on Vercel for Prisma migrations. Use the non-pooled Neon connection URL.",
  );
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  engine: "classic",
  // Avoid running migrations through pooled URLs; advisory locks require a direct connection.
  // An empty URL is allowed here so `prisma generate` (and therefore `npm run build`/tests) works
  // on a fresh clone without a database; commands that need a connection still fail clearly.
  datasource: {
    url: prismaCliDatabaseUrl ?? "",
  },
});
