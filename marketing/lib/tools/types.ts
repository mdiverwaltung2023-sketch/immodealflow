/**
 * Shared types for the homepage "02 — Werkzeuge" tools.
 * See docs/werkzeuge-api.md for the full request/response contracts.
 */

/** Per-field validation messages, keyed by request field name. */
export type FieldErrors<K extends string = string> = Partial<Record<K, string>>;

export type ToolErrorKind =
  | "network" // no connection / CORS / DNS
  | "timeout" // no answer within the timeout
  | "rejected" // HTTP 4xx — input refused by the backend
  | "rate-limited" // HTTP 429
  | "server" // HTTP 5xx
  | "invalid-response" // 2xx, but the body does not match the documented contract
  | "aborted"; // superseded or component unmounted — never shown to the user

/**
 * Outcome of one tool request.
 * - ok:           genuine backend response (validated against the contract)
 * - sample:       DEMONSTRATION ONLY — fixed sample data, shown with a visible
 *                 "Beispieldaten" label. Only possible when no endpoint is set
 *                 AND NEXT_PUBLIC_TOOLS_SAMPLE_DATA=true.
 * - unconfigured: no endpoint configured → the UI offers the honest next step
 * - error:        request failed; `message` is user-facing German text
 */
export type ToolResult<T> =
  | { status: "ok"; data: T }
  | { status: "sample"; data: T }
  | { status: "unconfigured" }
  | { status: "error"; kind: ToolErrorKind; message: string };

export type Validation<T, K extends string> = { ok: true; data: T } | { ok: false; errors: FieldErrors<K> };
