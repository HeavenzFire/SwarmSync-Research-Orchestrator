/**
 * Minimal browser client for the existing HeavenzFire API.
 *
 * Security: pass a short-lived, operator-supplied bearer token at call time.
 * This module never persists credentials or writes them to localStorage.
 * The current API is loopback-first; browser access also requires an explicitly
 * configured CORS allowlist on the API for the dashboard's exact origin.
 */

export interface HeavenzFireHealth {
  ok: boolean;
  service: string;
  version: string;
  authConfigured: boolean;
  providers: Record<string, boolean>;
}

export interface HeavenzFireModel {
  id: string;
  object: "model";
  owned_by: string;
}

export interface HeavenzFireAgentResult {
  agentId: string;
  role: string;
  status: "completed" | "failed";
  elapsedMs: number;
  output?: string;
  outputSha256?: string;
  error?: string;
}

export interface HeavenzFireSwarmReport {
  schemaVersion: number;
  runId: string;
  startedAt: string;
  finishedAt: string;
  mission: string;
  provider: string;
  model: string;
  plannedAgents: number;
  completedAgents: number;
  failedAgents: number;
  concurrency: number;
  peakConcurrency: number;
  status: "completed" | "partial" | "failed";
  results: HeavenzFireAgentResult[];
  evidenceFile?: string;
  reportSha256?: string;
}

export interface RunSwarmInput {
  mission: string;
  context?: string;
  provider?: string;
  model?: string;
  maxAgents?: number;
  concurrency?: number;
  maxOutputTokens?: number;
}

export class HeavenzFireApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "HeavenzFireApiError";
    this.status = status;
    this.code = code;
  }
}

export interface HeavenzFireClientOptions {
  baseUrl: string;
  /** Supply at call time; do not store in browser persistence. */
  getToken: () => string;
  fetchImpl?: typeof fetch;
}

export function createHeavenzFireClient(options: HeavenzFireClientOptions) {
  const baseUrl = options.baseUrl.replace(/\/+$/, "");
  const fetchImpl = options.fetchImpl ?? fetch;

  async function request<T>(
    route: string,
    init: RequestInit = {},
    authenticated = true,
  ): Promise<T> {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    if (init.body) headers.set("Content-Type", "application/json");

    if (authenticated) {
      const token = options.getToken().trim();
      if (!token) {
        throw new HeavenzFireApiError(
          "Enter the local HeavenzFire API token before using protected endpoints.",
          401,
          "missing_client_token",
        );
      }
      headers.set("Authorization", `Bearer ${token}`);
    }

    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}${route}`, {
        ...init,
        headers,
        cache: "no-store",
        credentials: "omit",
      });
    } catch {
      throw new HeavenzFireApiError(
        "Could not reach HeavenzFire API. Check that the local service is running and that browser CORS allows this dashboard origin.",
        0,
        "network_or_cors_error",
      );
    }

    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      const error = payload?.error;
      throw new HeavenzFireApiError(
        typeof error?.message === "string" ? error.message : `HeavenzFire API returned HTTP ${response.status}.`,
        response.status,
        typeof error?.code === "string" ? error.code : "http_error",
      );
    }
    return payload as T;
  }

  return Object.freeze({
    health: () => request<HeavenzFireHealth>("/health", {}, false),
    models: () => request<{ object: "list"; data: HeavenzFireModel[] }>("/v1/models"),
    runSwarm: (input: RunSwarmInput) =>
      request<HeavenzFireSwarmReport>(
        "/v1/swarm/run",
        { method: "POST", body: JSON.stringify(input) },
      ),
  });
}
