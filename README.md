# API Contract Drift & OpenAPI Mock · PactPulse

[![gifts1912/PactPulse MCP server](https://glama.ai/mcp/servers/gifts1912/PactPulse/badges/score.svg)](https://glama.ai/mcp/servers/gifts1912/PactPulse)

> **Catch API contract drift before runtime: statically align Backend routes, OpenAPI 3.x specs, and Frontend callers, debug `.http` & SSE streams with automatic secret masking, and spin up a deterministic `127.0.0.1` mock server — 100% locally with zero cloud or LLM cost.**

![PactPulse Demo](assets/demo-pactpulse-en.gif)

## Install

### DeepSeek Harness (`dsh`)

```bash
dsh plugin --profile web add dsh-pactpulse
```

### Claude Code / Codex / Cursor / Antigravity (CLI + MCP)

```bash
npx -y pactpulse-mcp@latest install --hosts claude-code
npx -y pactpulse-mcp@latest install --hosts codex
npx -y pactpulse-mcp@latest install --hosts cursor
npx -y pactpulse-mcp@latest install --hosts antigravity
```

### VS Code / Cursor / Windsurf / TRAE

Install **API Contract Drift & OpenAPI Mock · PactPulse** (`inkmap.pactpulse-vscode`) from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=inkmap.pactpulse-vscode) or [Open VSX](https://open-vsx.org/extension/inkmap/pactpulse-vscode) (or install `pactpulse-<version>.vsix` from [GitHub Releases](https://github.com/gifts1912/PactPulse/releases/latest)).

### ChatGPT & OpenAI Codex (Universal Agent Plugin & GitHub Marketplace)

- **ChatGPT Web & Desktop (`chatgpt.com/plugins`)**: Download [`pactpulse-chatgpt-plugin.zip`](https://github.com/gifts1912/PactPulse/releases/latest/download/pactpulse-chatgpt-plugin.zip) and upload it via **Add → Upload plugin archive**.
- **Codex CLI & GitHub Marketplace**:

```bash
codex plugin marketplace add gifts1912/PactPulse
```

## Features

- **3-Way Contract Drift Matrix**: Scans Express, Fastify, Next.js App Router, NestJS, Python FastAPI, and Go Gin routes against OpenAPI 3.x (`JSON` & `YAML` with `$ref` / `allOf`) and frontend `fetch` / `axios` callers.
- **7 Drift Categories with `file:line` Evidence**: Flags `FIELD_CASING_DRIFT` (`user_id` vs `userId`), `MISSING_REQUIRED_PARAM`, `METHOD_MISMATCH`, `MISSING_BACKEND_ROUTE`, `UNDOCUMENTED_ROUTE`, `RESPONSE_FIELD_DRIFT`, and `UNHANDLED_ERROR_STATUS` (`409` / `422`), computing a `0..100` Contract Sync Score.
- **Local `.http` / REST & SSE Runner**: Parse `.http` files (`###` blocks, `{{vars}}`), inspect `text/event-stream` SSE chunk timelines, measure latency, and automatically mask `Authorization: Bearer ****` and `x-api-key: ****` headers.
- **Deterministic `127.0.0.1` OpenAPI Mock**: Spin up an ephemeral local mock server from OpenAPI schemas with deterministic fixtures, SSE streams, and `_mockStatus` / `x-mock-status` overrides.
- **Zero-Setup Studio UI**: Run `pactpulse serve --open` (or open `?demo=1` / click **Try Demo** in DeepSeek Harness) to inspect the interactive drift matrix, `.http`/SSE runner, and local mock with zero repo setup.

## Example

Run a 3-way contract drift check directly from the CLI or inside your AI coding agent (`pactpulse_check_drift` / `/pactpulse`):

```bash
npx -y pactpulse-mcp@latest drift --repo .
```

PactPulse outputs a concise `<pactpulse_brief>` block that coding agents can act on immediately:

```xml
<pactpulse_brief score="42/100" errors="4" warnings="4">
- [ERROR] FIELD_CASING_DRIFT POST /api/checkout: frontend sends "userId", contract/backend expects "user_id" (web/api/checkoutClient.ts:2)
- [ERROR] MISSING_REQUIRED_PARAM POST /api/checkout: omits required field "currency" (web/api/checkoutClient.ts:2)
- [ERROR] METHOD_MISMATCH PUT /api/orders/{id}: contract/backend defines PATCH /api/orders/{id} (web/api/checkoutClient.ts:12)
- [ERROR] MISSING_BACKEND_ROUTE GET /api/orders/{id}/receipt: no matching backend route found (web/api/checkoutClient.ts:21)
</pactpulse_brief>
```

### Team Git `pre-commit` & Lefthook Gate

Add this 5-line gate in `lefthook.yml` (or `.husky/pre-commit`) so renamed JSON keys or missing OpenAPI routes are caught before commit:

```yaml
pre-commit:
  commands:
    pactpulse:
      run: npx -y pactpulse-mcp@latest drift --repo .
```

```bash
# .husky/pre-commit
npx -y pactpulse-mcp@latest drift --repo .
```

## Configuration

Add PactPulse to any MCP-compatible client (`~/.cursor/mcp.json`, `.mcp.json`, or Antigravity `mcp_config.json`):

```json
{
  "mcpServers": {
    "pactpulse": {
      "command": "npx",
      "args": ["-y", "pactpulse-mcp@latest", "mcp"]
    }
  }
}
```

Or configure DeepSeek Harness in `cordis.patch.yml`:

```yaml
- insert:
    - id: pactpulse
      name: dsh-pactpulse
```

## Pricing & Privacy

- 100% local code scanning, `.http`/SSE execution, and mocking — zero source code or credentials sent to any cloud LLM.
- Try before you subscribe: the built-in example in the Studio runs without Pro and without signing in, so you see the full 3-way matrix, drift findings, agent brief and mock response previews first. Checking your own repository, sending requests, starting the mock and the request history need Pro.
- Pro is a subscription: **¥3.9 / month** in mainland China (WeChat Pay auto-renewal) or **$19.9 / year** elsewhere (card). New subscribers get a **7-day free trial**: sign in, sign the WeChat contract or enter a card, and nothing is charged until day 7. Cancel any time; access lasts to the end of the paid period. There is no one-time purchase; earlier one-time purchases remain valid forever. Without Pro, only `pactpulse_open` / the Studio sign-in page work.
- Homepage: https://zhiyuanv.com/pactpulse.html · Issues: https://github.com/gifts1912/PactPulse/issues

---

## More Local-First Tools by Zhiyuan Vision

- **[AI Notes, Memo & Second Brain · NoteRecall](https://www.zhiyuanv.com/en/noterecall.html?utm_source=github_crosspromo)** ([GitHub](https://github.com/gifts1912/NoteRecall)) — Native macOS, Windows & Linux desktop app + local `stdio` MCP server. Keep plain-text Markdown notes in `~/NoteRecall` and your own LLM API keys strictly in `~/.noterecall` (zero cloud upload, GDPR / UK-GDPR / PIPEDA / PDPA friendly), with confirm-before-filing capture, per-item TODO progress, and character-verified date-cited Q&A (`brew install --cask gifts1912/tap/noterecall`).
- **[Inkmap](https://www.zhiyuanv.com/en/inkmap.html?utm_source=github_crosspromo)** ([GitHub](https://github.com/gifts1912/InkMap)) — Two-way editable Markdown mind map, logic chart & Mermaid visual canvas.
- **[ClaimDiff](https://www.zhiyuanv.com/en/claimdiff.html?utm_source=github_crosspromo)** ([GitHub](https://github.com/gifts1912/ClaimDiff)) — Feature-grouped AI git diff verification & split-commit studio.
- **[WarmPass](https://www.zhiyuanv.com/en/warmpass.html?utm_source=github_crosspromo)** ([GitHub](https://github.com/gifts1912/WarmPass)) — Cross-agent (<1,500-token) live coding session handoff across Cursor, Claude Code, Codex & Antigravity.

