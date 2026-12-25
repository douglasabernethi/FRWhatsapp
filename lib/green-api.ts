import "server-only";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value.replace(/\/$/, "");
}

function credentials() {
  const apiUrl = required("GREEN_API_URL");
  const instanceId = required("GREEN_API_INSTANCE_ID");
  const token = required("GREEN_API_TOKEN");
  return { apiUrl, instanceId, token };
}

function endpoint(method: string) {
  const { apiUrl, instanceId, token } = credentials();
  return `${apiUrl}/waInstance${encodeURIComponent(instanceId)}/${method}/${encodeURIComponent(token)}`;
}

async function providerRequest<T>(method: string, init?: RequestInit): Promise<T> {
  const response = await fetch(endpoint(method), {
    ...init,
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers
    }
  });

  const raw = await response.text();
  let data: unknown = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = { message: raw }; }

  if (!response.ok) {
    const detail = typeof data === "object" && data && "message" in data
      ? String((data as { message: unknown }).message)
      : `GREEN-API returned HTTP ${response.status}`;
    throw new Error(detail);
  }
  return data as T;
}

export function getInstanceState() {
  return providerRequest<{ stateInstance?: string }>("getStateInstance");
}

export function getInstanceSettings() {
  return providerRequest<Record<string, unknown>>("getSettings");
}

export function sendTextMessage(chatId: string, message: string) {
  return providerRequest<{ idMessage?: string }>("sendMessage", {
    method: "POST",
    body: JSON.stringify({ chatId, message })
  });
}
