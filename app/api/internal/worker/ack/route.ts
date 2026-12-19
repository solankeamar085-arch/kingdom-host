import "server-only";
import { createHash } from "node:crypto";
import { readBoundedJson } from "../../../../../runtime/read-bounded-json";
import { authenticateWorkerRequest } from "../../../../../runtime/authenticate-worker-request";
import { createWorkerAuthDependencies } from "../../../../../runtime/worker-auth-dependencies";
import { authorizeWorkerJobScope } from "../../../../../runtime/authorize-worker-job-scope";
import { acknowledgeRunnerJob } from "../../../../../runtime/acknowledge-runner-job";
import { isRunnerState } from "../../../../../runtime/runner-state-transition";

const ROUTE_PATH = "/internal/worker/ack";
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
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value))
    return Response.json({ error: "Invalid worker request." }, { status: 400 });
  const body = parsed.value as Record<string, unknown>;
  const allowed = ["jobId", "fencingToken", "expectedStatus", "nextStatus", "resultCode", "errorMessage"];
  const validResultCode = body.resultCode === "ok" || body.resultCode === "failed";
  if (Object.keys(body).some((key) => !allowed.includes(key)) ||
      typeof body.jobId !== "string" || !Number.isSafeInteger(body.fencingToken) ||
      !isRunnerState(body.expectedStatus) || !isRunnerState(body.nextStatus) ||
      !validResultCode ||
      (body.errorMessage !== undefined && (typeof body.errorMessage !== "string" || body.errorMessage.length > 1000)))
    return Response.json({ error: "Invalid acknowledgement request." }, { status: 400 });

  const jobId = body.jobId;
  const rawBody = await rawBodyPromise;
  const bodySha256 = createHash("sha256").update(rawBody, "utf8").digest("hex");
  const dependencies = createWorkerAuthDependencies(async (workerId, method, path) => {
    if (path !== ROUTE_PATH || method.toUpperCase() !== "POST") return false;
    return authorizeWorkerJobScope({ workerId, method, path, jobId });
  });
  const auth = await authenticateWorkerRequest({ envelope: envelopeFromHeaders(request), method: "POST", path: ROUTE_PATH, bodySha256 }, dependencies);
  if (!auth.authenticated) return Response.json({ error: "Worker authentication denied." }, { status: 401 });
  const result = await acknowledgeRunnerJob({
    jobId, workerId: auth.workerId, fencingToken: body.fencingToken as number,
    expectedStatus: body.expectedStatus, nextStatus: body.nextStatus,
    resultCode: body.resultCode as "ok" | "failed", errorMessage: body.errorMessage as string | undefined,
  });
  if (!result.acknowledged) return Response.json({ error: "Acknowledgement rejected." }, { status: 409 });
  return Response.json({ acknowledged: true, status: result.status }, { status: 200 });
}