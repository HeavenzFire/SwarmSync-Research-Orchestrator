# SwarmSync ↔ HeavenzFire integration

## Current integration point

The HeavenzFire repository already contains a local-first HTTP service at
`services/heavenzfire-api`. Its documented interface includes:

- `GET /health` — unauthenticated service/provider configuration status.
- `GET /v1/models` — authenticated model catalogue.
- `POST /v1/swarm/run` — authenticated bounded multi-agent run.

The swarm route delegates to the existing `agent-swarm.cjs` implementation.
That implementation defines 16 specialist roles, enforces a maximum of 16
workers and records per-agent completion/failure, elapsed time and output
hashes. The current workers receive only the mission and supplied context;
they do not have GitHub write, shell, or browser permissions.

## Added client module

`src/lib/heavenzfire-client.ts` provides a typed browser-facing wrapper for
health, model listing and swarm execution. It does not add dependencies and
does not persist the bearer token. The caller supplies a token getter so the
UI can keep the operator-entered token in component memory and clear it when
the session ends.

Example:

```ts
import { createHeavenzFireClient } from "./lib/heavenzfire-client";

const client = createHeavenzFireClient({
  baseUrl: "http://127.0.0.1:18796",
  getToken: () => apiTokenInComponentState,
});

const health = await client.health();
const models = await client.models();
const report = await client.runSwarm({
  mission: "Review the current research plan and identify testable gaps.",
  provider: "ollama",
  model: "qwen2.5:0.5b",
  maxAgents: 4,
  concurrency: 2,
});
```

The model/provider values above are examples only; they must be selected from
the live model catalogue and the provider configuration on the user's machine.

## Browser/network requirements — not yet solved

The existing API server currently does not emit CORS headers or handle
preflight requests. A browser dashboard served from a different origin cannot
call it directly yet. Do not work around this by enabling wildcard CORS or
embedding a shared API key in frontend source.

The next implementation step is an explicit, exact-origin CORS allowlist on
the API (for example `HF_CORS_ORIGINS`) plus preflight handling and tests.
For a remotely accessed dashboard, use a same-origin backend-for-frontend
proxy with user sessions; do not expose the shared `HF_API_KEYS` secret to
other users or to a public browser bundle. Keep the API loopback-only unless
a separately reviewed TLS/reverse-proxy deployment is configured.

## Source synchronization gap

The GitHub repository currently contains only the stock AI Studio README.
The React app files described in the AI Studio session (components, context,
types, styles and Vite configuration) are not present in this repository.
This client module is therefore an integration foundation, not a completed
dashboard wiring. Import/sync the actual AI Studio source before modifying
its components or claiming the dashboard is connected.

## Acceptance checks for the next increment

1. Add exact-origin CORS allowlisting and OPTIONS preflight tests to
   `services/heavenzfire-api`.
2. Import the AI Studio React source into this repository.
3. Add a connection settings panel that accepts API base URL and a
   session-memory-only token, with a visible disconnect/clear action.
4. Show live API health and models; display unreachable, unauthorized and
   CORS errors distinctly.
5. Add a mission submission flow with progress/polling or request lifecycle
   state, then render the returned per-agent report without fabricating
   intermediate activity.
6. Add tests using a fake fetch implementation; no paid provider calls should
   be needed for client tests.
7. Verify a local end-to-end run against the actual HeavenzFire API before
   describing the dashboard as integrated.

## Evidence and limits

Repository inspection confirmed the API route declarations and the 16-role
worker implementation in the HeavenzFire source. No live API request, browser
CORS handshake, model inference, or end-to-end dashboard test was performed
as part of this change. Those remain explicit validation tasks.
