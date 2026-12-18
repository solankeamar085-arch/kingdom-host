-- KINGDOM HOST: add optional public GitHub source URL to existing deployment records
-- Run once in the same Neon database connected to Vercel Production.
ALTER TABLE "Deployment"
ADD COLUMN IF NOT EXISTS "sourceUrl" VARCHAR(2048);
