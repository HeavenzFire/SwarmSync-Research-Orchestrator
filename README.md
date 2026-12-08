# SwarmSync Research Orchestrator

SwarmSync is the React research-orchestration dashboard project created in
Google AI Studio. The intended integration is to use the existing
[HeavenzFire local API](https://github.com/HeavenzFire/HeavenzFire/tree/main/services/heavenzfire-api)
for model discovery and bounded multi-agent execution.

## Integration status

- [Typed HeavenzFire API client](src/lib/heavenzfire-client.ts) — added.
- [Integration boundary and acceptance checks](docs/INTEGRATION.md) — documented.
- AI Studio React source — **not yet present in this repository**.
- Browser-to-API CORS allowlisting — **not yet implemented**.
- Live end-to-end dashboard execution — **not yet verified**.

The dashboard previously showed an in-memory simulation. Simulated agent
activity, vector search, collaboration and encryption indicators must not be
represented as persistent backend capabilities until their real services and
tests are connected.

## Local HeavenzFire API

The existing API documents these routes:

- `GET /health`
- `GET /v1/models` (Bearer-authenticated)
- `POST /v1/swarm/run` (Bearer-authenticated)

The swarm service currently runs up to 16 bounded specialist calls. It is not
a set of 16 independently deployed model instances and its workers do not
have arbitrary tool or repository-write access.

See [docs/INTEGRATION.md](docs/INTEGRATION.md) before wiring the UI. In
particular, the API currently has no browser CORS support. Do not embed a
shared API key in frontend source or enable wildcard CORS as a shortcut.

## Development source

Import/sync the React source from the Google AI Studio app before attempting
to build or run the dashboard from this repository. Until those files are
present, this repository contains the integration client and its design
contract, not a complete runnable dashboard.
