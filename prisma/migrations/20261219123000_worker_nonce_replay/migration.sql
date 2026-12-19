CREATE TABLE "WorkerNonce" ("id" VARCHAR(64) NOT NULL, "workerId" VARCHAR(100) NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "WorkerNonce_pkey" PRIMARY KEY ("id"));
CREATE INDEX "WorkerNonce_expiresAt_idx" ON "WorkerNonce"("expiresAt");
CREATE INDEX "WorkerNonce_workerId_createdAt_idx" ON "WorkerNonce"("workerId", "createdAt");
