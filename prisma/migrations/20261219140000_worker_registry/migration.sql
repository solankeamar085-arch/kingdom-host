CREATE TABLE "WorkerRegistry" (
    "id" VARCHAR(80) NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "canClaimJobs" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WorkerRegistry_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "WorkerRegistry_enabled_canClaimJobs_idx"
ON "WorkerRegistry"("enabled", "canClaimJobs");
