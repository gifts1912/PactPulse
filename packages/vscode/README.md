# API Contract Drift & OpenAPI Mock · PactPulse

**Local-first API client, 3-way OpenAPI 3.x contract drift detector (Backend routes ↔ OpenAPI ↔ Frontend callers), SSE/HTTP runner with secret masking, and deterministic `127.0.0.1` mock server.**

## Features

- **3-Way Contract Drift Matrix**: Compares Express, Fastify, Koa, Hono, Next.js, NestJS, Nitro, SvelteKit, FastAPI, Flask, Spring, Gin, Echo, Fiber, Chi, and Go net/http routes against OpenAPI 3.x / Swagger 2.0 (JSON & YAML) and frontend callers (`fetch`, `axios` and wrapped clients, SWR, EventSource, Angular HttpClient). Flags `FIELD_CASING_DRIFT` (`user_id` vs `userId`), `METHOD_MISMATCH`, `MISSING_BACKEND_ROUTE`, `UNDOCUMENTED_ROUTE`, `MISSING_REQUIRED_PARAM`, `RESPONSE_FIELD_DRIFT`, and `UNHANDLED_ERROR_STATUS`.
- **Local `.http` / REST & SSE Runner**: Send `.http` files (VS Code REST Client syntax) and pasted cURL commands, reuse values from an earlier response, measure latency, inspect SSE chunk timelines, and mask `Authorization` / `x-api-key` secrets automatically.
- **Deterministic `127.0.0.1` OpenAPI Mock**: Spin up a local mock server directly from an OpenAPI file or recorded responses, callable from local pages, with status code overrides.
- **Zero Cloud / LLM Cost**: 100% deterministic local analysis on Node >= 24.

## Commands

- **PactPulse: Open API Drift & Mock Studio** (`pactpulse.openStudio`)
- **PactPulse: Check 3-Way Contract Drift Now** (`pactpulse.checkDrift`)
- **PactPulse: Rate 5 Stars ⭐** (`pactpulse.rateExtension`)

## Privacy & Pricing

- 100% local code scanning, HTTP execution, and mocking.
- Free and unlimited, without signing in: scanning, drift checks, requests, history and mock previews. Starting a mock server of your own API needs Pro: ¥19.9 one-time lifetime in mainland China (WeChat Pay) or $5 one-time lifetime elsewhere (card), with a 7-day full refund. The page shows the WeChat Pay code at once; Pro unlocks on payment, and linking an email comes afterwards. Earlier purchases remain valid.
- Homepage: https://zhiyuanv.com/pactpulse.html · Privacy: https://zhiyuanv.com/software.html#pactpulse-privacy
