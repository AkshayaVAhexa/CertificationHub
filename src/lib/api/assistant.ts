import type { AppRole, AssistantResponse, DraftResponse } from "@/lib/api/contracts";
import { postJson, streamNdjson } from "@/lib/api/client";

export async function askOpsCopilot(message: string, role: AppRole, context?: Record<string, unknown>) {
  return postJson<AssistantResponse>("/api/assistant/ops", { message, role, context });
}

export async function streamOpsCopilot(
  message: string,
  role: AppRole,
  context: Record<string, unknown>,
  onEvent: (event: Record<string, unknown>) => void,
) {
  return streamNdjson("/api/assistant/ops/stream", { message, role, context }, onEvent);
}

export async function askCandidateAssistant(message: string, context?: Record<string, unknown>) {
  return postJson<AssistantResponse>("/api/candidate/assistant", {
    message,
    role: "COORDINATOR",
    context,
  });
}

export async function streamCandidateAssistant(
  message: string,
  context: Record<string, unknown>,
  onEvent: (event: Record<string, unknown>) => void,
) {
  return streamNdjson(
    "/api/candidate/assistant/stream",
    { message, role: "COORDINATOR", context },
    onEvent,
  );
}

export async function requestDraft(payload: {
  kind: "eligibility_rationale" | "result_summary" | "voucher_communication" | "coordinator_summary";
  registration_id?: string;
  voucher_id?: string;
  drive_id?: string;
  role: AppRole;
}) {
  return postJson<DraftResponse>("/api/assistant/draft", payload);
}
