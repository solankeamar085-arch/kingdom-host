import "server-only";
import { createHash } from "node:crypto";
import { readBoundedBytes, parseBoundedJsonBytes } from "../../../../../runtime/read-bounded-bytes";
import { validateQueueClaimRequest } from "../../../../../runtime/queue-claim-request";
import { authenticateWorkerRequest } from "../../../../../runtime/authenticate-worker-request";
import { createWorkerAuthDependencies } from "../../../../../runtime/worker-auth-dependencies";
import { authorizeQueueClaimWorker } from "../../../../../runtime/authorize-queue-claim-worker";
import { claimNextRunnerJob } from "../../../../../runtime/claim-next-runner-job";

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
  // Read once, enforce the actual stream size, and sign/hash the exact bytes.
  const bounded = await readBoundedBytes(request, MAX_BODY_BYTES);
  if (!bounded.ok) return Response.json({ error: bounded.error }, { status: bounded.status });

  const bodySha256 = createHash("sha256").update(bounded.bytes).digest("hex");
  const parsed = parseBoundedJsonBytes(bounded.bytes);
  if (parsed === null) {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const claimRequest = validateQueueClaimRequest(parsed);
  if (!claimRequest.ok) {
    return Response.json({ error: "Invalid claim request." }, { status: 400 });
  }

  const dependencies = createWorkerAuthDependencies(async (workerId, method, path) => {
    if (path !== ROUTE_PATH || method.toUpperCase() !== "POST") return false;
    return authorizeQueueClaimWorker({ workerId, method, path });
  });

  const auth = await authenticateWorkerRequest({
    envelope: envelopeFromHeaders(request),
    method: "POST",
    path: ROUTE_PATH,
    bodySha256,
  }, dependencies);
  if (!auth.authenticated) {
    return Response.json({ error: "Worker authentication denied." }, { status: 401 });
  }

  const result = await claimNextRunnerJob({
    authenticatedWorkerId: auth.workerId,
    leaseSeconds: claimRequest.value.leaseSeconds,
  });
  if (!result.ok) return Response.json({ error: "No job currently claimable." }, { status: 409 });
  return Response.json({ job: result.job }, { status: 200 });
}
