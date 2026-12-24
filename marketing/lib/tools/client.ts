/**
 * Transport for the Werkzeuge tools: JSON POST with timeout, abort support,
 * HTTP-status → user-message mapping and contract validation of the response.
 *
 * All three tools go through `postTool`. If the backend needs auth headers,
 * cookies (credentials) or a different base URL, change it HERE once.
 */
import type { ToolErrorKind, ToolResult } from "./types";

/**
 * Demonstration mode. When "true" AND a tool has no endpoint configured, the
 * tool returns fixed, clearly labelled sample data instead of "unconfigured".
 * Never enable on the public production site.
 */
export const TOOLS_SAMPLE_MODE = process.env.NEXT_PUBLIC_TOOLS_SAMPLE_DATA === "true";

const DEFAULT_TIMEOUT_MS = 15_000;

const messages: Record<Exclude<ToolErrorKind, "aborted">, string> = {
  network: "Keine Verbindung zum Dienst. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut.",
  timeout: "Der Dienst antwortet gerade nicht. Bitte versuchen Sie es in einem Moment erneut.",
  rejected: "Die Angaben konnten nicht verarbeitet werden. Bitte prüfen Sie Ihre Eingaben.",
  "rate-limited": "Zu viele Anfragen in kurzer Zeit. Bitte warten Sie einen Moment und versuchen Sie es erneut.",
  server: "Der Dienst ist vorübergehend nicht erreichbar. Bitte versuchen Sie es später erneut.",
  "invalid-response": "Die Antwort des Dienstes war unvollständig. Bitte versuchen Sie es später erneut.",
};

function fail<T>(kind: ToolErrorKind, message?: string): ToolResult<T> {
  return { status: "error", kind, message: message ?? (kind === "aborted" ? "" : messages[kind]) };
}

/** Optional backend message for 4xx responses: `{ "message": "…" }` (German, user-facing). */
function serverMessage(json: unknown): string | undefined {
  if (typeof json === "object" && json !== null && "message" in json) {
    const m = (json as { message: unknown }).message;
    if (typeof m === "string" && m.trim() && m.length <= 300) return m.trim();
  }
  return undefined;
}

export async function postTool<T>(opts: {
  endpoint: string;
  body: unknown;
  /** Returns the typed response, or null if the body does not match the contract. */
  parse: (json: unknown) => T | null;
  signal?: AbortSignal;
  timeoutMs?: number;
}): Promise<ToolResult<T>> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  opts.signal?.addEventListener("abort", forwardAbort, { once: true });

  try {
    const res = await fetch(opts.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(opts.body),
      signal: controller.signal,
      credentials: "omit", // switch to "include" if the API relies on session cookies
      cache: "no-store",
    });
    const json: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      if (res.status === 429) return fail("rate-limited");
      if (res.status >= 400 && res.status < 500) return fail("rejected", serverMessage(json));
      return fail("server");
    }
    const data = opts.parse(json);
    return data === null ? fail("invalid-response") : { status: "ok", data };
  } catch {
    if (opts.signal?.aborted) return fail("aborted");
    return fail(timedOut ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener("abort", forwardAbort);
  }
}

/**
 * Result for a tool without endpoint: fixed sample data in demo mode (after a
 * short delay so the loading state is visible), otherwise "unconfigured".
 */
export function withoutEndpoint<T>(sample: T, signal?: AbortSignal): Promise<ToolResult<T>> {
  if (!TOOLS_SAMPLE_MODE) return Promise.resolve({ status: "unconfigured" });
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve({ status: "sample", data: sample }), 700);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        resolve(fail("aborted"));
      },
      { once: true },
    );
  });
}
