import "server-only";
import { createHash } from "node:crypto";
import { readBoundedJson } from "../../../../../runtime/read-bounded-json";
import { authenticateWorkerRequest } from "../../../../../runtime/authenticate-worker-request";
import { createWorkerAuthDependencies } from "../../../../../runtime/worker-auth-dependencies";
import { authorizeWorkerJobScope } from "../../../../../runtime/authorize-worker-job-scope";
import { claimRunnerJobAtomically } from "../../../../../runtime/atomic-worker-claim";

const ROUTE_PATH = "/internal/worker/claim";
const MAX_BODY_BYTES = 4096;

function envelopeFromHeaders(request: Request) {
  return {
    workerId: request.headers.get("x-kingdom-worker-id") ?? "",
    timestamp: request.headers.get("x-kingdom-worker-timestamp") ?? "",
    nonce: request.headers.get("x-kingdom-worker-nonce") ?? "",
    signature: request.headers.get("x-kingdom-worker-signature") ?? "",
  };
}

export async function POST(request: Request): Promise<Response> {
  const rawBodyPromise = request.clone().text();
  const parsed = await readBoundedJson(request, MAX_BODY_BYTES);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: parsed.status });
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) {
    return Response.json({ error: "Invalid worker request." }, { status: 400 });
  }
  const body = parsed.value as Record<string, unknown>;
  if (Object.keys(body).some((key) => !["jobId", "leaseSeconds"].includes(key)) ||
      typeof body.jobId !== "string" ||
      !Number.isSafeInteger(body.leaseSeconds) ||
      (body.leaseSeconds as number) < 15 ||
      (body.leaseSeconds as number) > 120) {
    return Response.json({ error: "Invalid claim request." }, { status: 400 });
  }

  // Worker clients must sign the exact UTF-8 JSON bytes they send as the body.
  // This route uses the parsed canonical body only to authorize job scope;
  // MAC verification hashes the original body via a clone before parsing.
  const rawBody = await rawBodyPromise;
  const bodySha256 = createHash("sha256").update(rawBody, "utf8").digest("hex");
  const dependencies = createWorkerAuthDependencies(async (workerId, method, path) => {
    if (path !== ROUTE_PATH || method.toUpperCase() !== "POST") return false;
    return authorizeWorkerJobScope({ workerId, method, path, jobId: body.jobId as string });
  });
  const auth = await authenticateWorkerRequest({
    envelope: envelopeFromHeaders(request),
    method: "POST",
    path: ROUTE_PATH,
    bodySha256,
  }, dependencies);
  if (!auth.authenticated) return Response.json({ error: "Worker authentication denied." }, { status: 401 });

  const result = await claimRunnerJobAtomically({
    jobId: body.jobId as string,
    authenticatedWorkerId: auth.workerId,
    leaseSeconds: body.leaseSeconds as number,
  });
  if (!result.ok) return Response.json({ error: "Job not claimable." }, { status: 409 });
  return Response.json({ job: result.job }, { status: 200 });
}
