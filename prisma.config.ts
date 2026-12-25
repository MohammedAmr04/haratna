import "dotenv/config";
import { config as loadDevelopmentEnv } from "dotenv";
import { defineConfig, env } from "prisma/config";

loadDevelopmentEnv({ path: ".env.development.local" });

// Vercel builds only generate the Prisma client; the frontend never connects to PostgreSQL.
// Keep Prisma CLI commands elsewhere strict so migrations still need the real DATABASE_URL.
const vercelBuildDatabaseUrl = process.env.VERCEL
  ? "postgresql://127.0.0.1:5432/haratna_build"
  : undefined;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? vercelBuildDatabaseUrl ?? env("DATABASE_URL") },
});
