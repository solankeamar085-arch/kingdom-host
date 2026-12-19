import "server-only";
import { createHash } from "node:crypto";
import { readBoundedJson } from "../../../../../runtime/read-bounded-json";
import { authenticateWorkerRequest } from "../../../../../runtime/authenticate-worker-request";
import { createWorkerAuthDependencies } from "../../../../../runtime/worker-auth-dependencies";
import { authorizeWorkerJobScope } from "../../../../../runtime/authorize-worker-job-scope";
import { renewRunnerJobLease } from "../../../../../runtime/renew-worker-lease";

const ROUTE_PATH = "/internal/worker/heartbeat";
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
  if (Object.keys(body).some((key) => !["jobId", "fencingToken", "leaseSeconds"].includes(key)) ||
      typeof body.jobId !== "string" ||
      !Number.isSafeInteger(body.fencingToken) ||
      !Number.isSafeInteger(body.leaseSeconds) ||
      (body.leaseSeconds as number) < 15 ||
      (body.leaseSeconds as number) > 120) {
    return Response.json({ error: "Invalid heartbeat request." }, { status: 400 });
  }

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

  const result = await renewRunnerJobLease({
    jobId: body.jobId as string,
    authenticatedWorkerId: auth.workerId,
    fencingToken: body.fencingToken as number,
    leaseSeconds: body.leaseSeconds as number,
  });
  if (!result.ok) return Response.json({ error: "Lease not renewable." }, { status: 409 });
  return Response.json({ leaseUntil: result.leaseUntil.toISOString() }, { status: 200 });
}
