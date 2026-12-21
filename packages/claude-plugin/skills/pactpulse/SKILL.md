---
name: pactpulse
description: Align backend routes, OpenAPI 3.x specs, and frontend API callers with 3-way contract drift analysis, .http/SSE verification conventions, and deterministic local mocking.
---

# API Contract Drift & OpenAPI Mock · PactPulse

PactPulse keeps backend endpoints, OpenAPI 3.x specifications, and frontend `fetch`/`axios` callers synchronized before runtime failures occur.

## 1. 3-Way Contract Alignment Checklist

When auditing or modifying an API endpoint across a repository:

1. **Backend Route Signature**: Verify framework route path, HTTP method, required params/body fields, response payload keys, and explicit `4xx`/`5xx` error statuses across Express, Fastify, Koa, Hono, Next.js, NestJS, Nitro, SvelteKit, FastAPI, Flask, Spring, Gin, Echo, Fiber, Chi, and Go net/http.
2. **OpenAPI 3.x Spec**: Ensure every implemented endpoint is documented under `paths` with accurate `requestBody.required`, property casing, `2xx` response schemas, and documented error status codes.
3. **Frontend Callers**: Verify `fetch`/`axios` calls match the exact HTTP method, normalized route template, casing (`user_id` vs `userId`), required fields, expected response keys, and explicit error-status handling (`409`, `422`, etc.).

## 2. Drift Categories & Remediation

- `MISSING_BACKEND_ROUTE`: Implement the missing route handler or remove stale frontend/OpenAPI references.
- `UNDOCUMENTED_ROUTE`: Add the missing operation to the OpenAPI specification.
- `METHOD_MISMATCH`: Align HTTP verb (`PUT` vs `PATCH`) across caller, spec, and handler.
- `FIELD_CASING_DRIFT`: Standardize `snake_case` vs `camelCase` keys consistently.
- `MISSING_REQUIRED_PARAM`: Pass all required path/query/body fields in callers.
- `RESPONSE_FIELD_DRIFT`: Align frontend property reads with actual response schema fields.
- `UNHANDLED_ERROR_STATUS`: Add explicit `4xx`/`5xx` handling in frontend callers.

## 3. Secret Hygiene

Always redact `Authorization`, `x-api-key`, and `Cookie` headers in examples, logs, and briefs (`Bearer ****`).

## Documentation & Local Studio

Full documentation, 3-way static drift analyzer, `.http`/SSE runner, and deterministic `127.0.0.1` mock engine: https://zhiyuanv.com/pactpulse.html and https://github.com/gifts1912/PactPulse.
