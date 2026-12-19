-- Add explicit worker identity and monotonically increasing fencing generation.
-- Additive migration: existing rows receive fencingToken=0 and no active worker.
ALTER TABLE "RunnerJob"
  ADD COLUMN "leaseWorkerId" VARCHAR(100),
  ADD COLUMN "fencingToken" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "RunnerJob_leaseUntil_idx" ON "RunnerJob"("leaseUntil");
