import type { AppRole } from "@/lib/api/contracts";

function browserApiBaseUrl() {
  return process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";
}

export function serverApiBaseUrl() {
  return process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";
}

export function apiAbsoluteUrl(path: string) {
  if (/^https?:\/\//.test(path)) {
    return path;
  }
  return `${serverApiBaseUrl()}${path}`;
}

export async function serverApiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${serverApiBaseUrl()}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<T>;
}

export async function browserApiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${browserApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<T>;
}

export async function postJson<T>(path: string, payload: unknown): Promise<T> {
  return browserApiFetch<T>(path, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function streamNdjson(
  path: string,
  payload: unknown,
  onEvent: (event: Record<string, unknown>) => void,
) {
  const response = await fetch(`${browserApiBaseUrl()}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok || !response.body) {
    throw new Error(await response.text());
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        continue;
      }
      onEvent(JSON.parse(trimmed) as Record<string, unknown>);
    }
  }

  if (buffer.trim()) {
    onEvent(JSON.parse(buffer) as Record<string, unknown>);
  }
}

export function rolePayload(role: AppRole) {
  return { actor_role: role, role };
}
