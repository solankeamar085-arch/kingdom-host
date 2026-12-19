import { describe, expect, it } from "vitest";
import { validateRunnerStateTransition } from "./runner-state-transition";

function validAck(input: {jobId:string;workerId:string;fencingToken:number;expectedStatus:string;nextStatus:string;resultCode:string;errorMessage?:string}): boolean {
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(input.jobId) || !/^[A-Z0-9_]{8,80}$/.test(input.workerId) ||
      !Number.isSafeInteger(input.fencingToken) || input.fencingToken < 1 ||
      !["ok","failed"].includes(input.resultCode) ||
      (input.errorMessage !== undefined && (typeof input.errorMessage !== "string" || input.errorMessage.length > 1000))) return false;
  const transition=validateRunnerStateTransition(input.expectedStatus,input.nextStatus);
  if(!transition.valid) return false;
  if(input.resultCode==="failed" && input.nextStatus!=="failed") return false;
  if(input.resultCode==="ok" && input.nextStatus==="failed") return false;
  return true;
}
describe("worker acknowledgement policy",()=>{
  const good={jobId:"job_123456",workerId:"WORKER_ALPHA",fencingToken:4,expectedStatus:"preparing",nextStatus:"ready",resultCode:"ok"};
  it("accepts a valid result and lifecycle transition",()=>expect(validAck(good)).toBe(true));
  it("rejects stale-shaped tokens, invalid transitions, and mismatched result",()=>{
    expect(validAck({...good,fencingToken:0})).toBe(false);
    expect(validAck({...good,expectedStatus:"queued",nextStatus:"running"})).toBe(false);
    expect(validAck({...good,resultCode:"failed"})).toBe(false);
    expect(validAck({...good,errorMessage:"x".repeat(1001)})).toBe(false);
  });
});
