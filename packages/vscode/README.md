# API Contract Drift & OpenAPI Mock · PactPulse

**Local-first API client, 3-way OpenAPI 3.x contract drift detector (Backend routes ↔ OpenAPI ↔ Frontend callers), SSE/HTTP runner with secret masking, and deterministic `127.0.0.1` mock server.**

## Features

- **3-Way Contract Drift Matrix**: Compares Express, Fastify, Next.js App Router, NestJS, FastAPI, and Go Gin routes against OpenAPI 3.x (JSON & YAML) and frontend `fetch` / `axios` callers. Flags `FIELD_CASING_DRIFT` (`user_id` vs `userId`), `METHOD_MISMATCH`, `MISSING_BACKEND_ROUTE`, `UNDOCUMENTED_ROUTE`, `MISSING_REQUIRED_PARAM`, `RESPONSE_FIELD_DRIFT`, and `UNHANDLED_ERROR_STATUS`.
- **Local `.http` / REST & SSE Runner**: Parse `.http` files, measure latency, inspect SSE chunk timelines, and mask `Authorization` / `x-api-key` secrets automatically.
- **Deterministic `127.0.0.1` OpenAPI Mock**: Spin up a local mock server directly from OpenAPI schemas with status code overrides.
- **Zero Cloud / LLM Cost**: 100% deterministic local analysis on Node >= 24.

## Commands

- **PactPulse: Open API Drift & Mock Studio** (`pactpulse.openStudio`)
- **PactPulse: Check 3-Way Contract Drift Now** (`pactpulse.checkDrift`)
- **PactPulse: Rate 5 Stars ⭐** (`pactpulse.rateExtension`)

## Privacy & Pricing

- 100% local code scanning, HTTP execution, and mocking.
- Pro is a subscription: ¥3.9 / month in mainland China (WeChat Pay auto-renewal) or $19.9 / year elsewhere (card). New subscribers get a 7-day free trial: sign in, sign the WeChat contract or enter a card, and nothing is charged until day 7. Cancel any time; access lasts to the end of the paid period. There is no one-time purchase; earlier one-time purchases remain valid forever.
- Homepage: https://zhiyuanv.com/pactpulse.html · Privacy: https://zhiyuanv.com/software.html#pactpulse-privacy
