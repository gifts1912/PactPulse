# Changelog

## 0.1.26 — 2026-12-30

恢复推荐卡片展示位置、可见时长及后续使用情况的统计，沿用已选的推荐偏好。

Restore the updated recommendation panel measurements for card position, visible time and follow-up use. Your recommendation settings still apply.

## 0.1.24 — 2026-12-30

改进推荐反馈统计，区分卡片展示位置与实际可见时长，并遵循推荐偏好设置。

Improve recommendation feedback measurement, including which suggestions were visible and for how long. Respect the selected recommendation preference.

## 0.1.23 — 2026-12-30

按当前工作场景推荐相关工具，支持服务端更新推荐内容。菜单卡片实际可见后才记录曝光，独立于任务提示的展示频率。

Improve related tool suggestions with workflow context and remotely managed recommendations. Keep menu impressions separate from task prompts.

## 0.1.22 (2026-12-30)

- Show the product catalog once in the paid account panel. Keep the product website available before purchase and refresh the offer when the purchase dialog opens.

## 0.1.20 (2026-12-28)

- Fixed WeChat Pay QR codes getting cut off in short sidebars. A checkout view is counted only after the code loads and is visible.

## 0.1.19 (2026-12-26)

- Billing & Account UI: Remove legacy 7-day refund copy and in-plugin refund button across web panels, paywall banners, and skill guides.

## 0.1.18 (2026-12-25)

- DeepSeek Harness desktop app: syncing a purchase made on the website now opens the browser with one click, instead of showing a link to click again.

## 0.1.17 (2026-12-25)

- DeepSeek Harness: the "+" page in the right sidebar now has a card for this plugin that says what it does; a click opens the plugin.
- DeepSeek Harness: when a session moves into a Git worktree, the plugin follows it there.
- DeepSeek Harness: introductions from several Yunfan plugins now share one card that leaves by itself and shows in at most two starts, instead of a strip per plugin.
- Pro purchases made on the website can be synced into the plugin with one click, and members are counted correctly.

## 0.1.16 (2026-12-23)

- Fixed: when an AI agent ran this tool from a conversation, the anonymous usage count was not sent. Nothing is sent from Claude, as before.

## 0.1.15 (2026-12-23)

- Recommendations of our other tools look the same everywhere: one card with an icon, a title and a line of text. A click anywhere on the card opens the product's page.
- If signing in cannot be finished after the code was accepted, the message now says to ask for a new code instead of blaming the mail service.
- NoteHandoff is described as a notes app for everyone, not only developers.

## 0.1.14 (2026-12-22)

- The Pro window is shorter: it no longer links to the page of the plugin you already have.
- New users see one recommendation of NoteHandoff, our free AI notes app, the first time they open the panel. It appears once per computer, and "don't recommend this" turns it off.
- Recommendations of NoteHandoff share one card design.

## 0.1.13 (2026-12-22)

- Signing in to Pro now works where the home folder cannot be written, such as inside a sandboxed agent. The sign-in is kept in a temporary folder or in memory instead, and the panel says that you may need to sign in again later.

## 0.1.12 (2026-12-22)

- Fixed: the link that switches the payment window between WeChat Pay and a bank card did nothing.
- Easier to read: stronger contrast for the example strip and the payment status, and the price note always matches the amount charged.

## 0.1.11 (2026-12-22)

- What is free changed: scanning, the 3-way contract check, sending requests, history and mock previews are free without a limit. Starting a mock server from your own API or recorded responses needs Pro; stopping it, its status and the example mock are free.
- The upgrade window says what is free and what the step needs.
- The payment window can switch between WeChat Pay and a bank card.

## 0.1.10 (2026-12-21)

- On a slow or dead network the page no longer waits for the account answer: its buttons work at once, instead of after up to 8 seconds.
- The 3-way check now reads source code with real parsers. Koa, Hono, Nitro, SvelteKit, Flask, Spring, Echo, Fiber, Chi and Go net/http routes are recognised, prefixes set in other files are applied, and wrapped axios clients, `.vue` / `.svelte` files, SWR, EventSource and Angular HttpClient calls are found.
- OpenAPI files: Swagger 2.0, `$ref` across files, and standard YAML are read correctly. When a project has several, the one that matches the most routes is used.
- Far fewer false alarms: what cannot be read from the code is left out and listed as a note instead of being reported.
- Request runner: `@variables`, `{{$guid}}` and similar, `{{login.response.body.$.token}}`, multi-line queries, GraphQL and pasted cURL commands. Pick which request to send when a text has several. Cmd/Ctrl+Enter sends.
- An SSE stream that never closes now shows the events received so far instead of an error.
- Mock server: local pages can call it (CORS), `/users/me` wins over `/users/{id}`, paths work with or without the server prefix, and generated data follows patterns, ranges, enums and formats in the schema.
- The result page lists findings first, can be filtered in large projects, and reads well in a narrow panel. In Chinese, findings are now in Chinese.

## 0.1.9 (2026-12-21)

- Recommendations: the panel offers other Yunfan tools at the same three moments as every Yunfan plugin: right after a task finishes, after a result has been on screen for a few seconds, and in the account panel's "More tools" list. One card at a time, dismissable with one click, never while you are typing or while a problem needs your attention.
- The card's slot now docks to the bottom of the window so a counted recommendation was really on screen.

## 0.1.8 (2026-12-21)

- VS Code: the card payment page opens beside the panel instead of over it, so paying no longer hides the panel (with two or more editor groups open it takes a tab as before).
- Narrow panels: the refund confirmation and error messages are no longer cut off.

## 0.1.7 (2026-12-20)

- Buying by card (outside mainland China): the card form starts loading as soon as the Pro window or the account panel appears, comes back into the panel by itself when it was slow to load, and is drawn dark in a dark panel.
- VS Code: the card payment page opens in the editor's own browser tab (VS Code 1.109 or later) instead of sending you to the system browser.
- An account that already has Pro is no longer handed an unpaid order.

## 0.1.6 (2026-12-17)

- Fixed: in VS Code, links in the panel (the website, buying, other tools) did nothing. They now open in your browser after VS Code asks once.

## 0.1.5 (2026-12-17)

- Fixed: the PactPulse panel did not open in newer DeepSeek Harness versions (0.3.0 and its previews).
- Inside Claude, PactPulse no longer sends any usage counts.

## 0.1.4 (2026-12-17)

- Update public repository and issue tracker links to `https://github.com/gifts1912`.

- Free for your first 5 projects, without sign-in. Everything done on the same project within two hours is one use; the built-in example never counts.
- Buying shows the WeChat Pay code at once, also inside Claude and Antigravity. Pro unlocks on payment; linking an email comes afterwards.

## 0.1.3 (2026-12-15)

- Domestic edition detection now selects Domestic (¥3.9 / month, WeChat Pay) whenever Chinese appears anywhere in the OS preferred language list (macOS `AppleLanguages`, Windows `User Profile\Languages` / `LocaleName`, Linux `LANGUAGE`), even when not the primary language, with `navigator.languages` fallback in client scripts.
- Replaced the paywall and account panel bundle link with NoteRecall cross-promotion (`https://www.zhiyuanv.com/noterecall.html`).

## 0.1.2 (2026-12-14)
- Pro is now a subscription: ¥3.9 / month (mainland China, WeChat Pay) or $19.9 / year (card), with a 7-day free trial for new subscribers after signing in. The 7-day trial without an account and the one-time purchase are gone; earlier one-time purchases remain valid forever.

## 0.1.1 (2026-12-11)

- New store title "API Contract Drift & OpenAPI Mock · PactPulse", with a description and search keywords picked by what people type in each store.
- Refreshed demo GIFs and social preview.
- A missing path, or nothing to compare, no longer scores 100.

## 0.1.0 (2026-12-09)

- Initial release of **API Client, OpenAPI Drift & Mock · PactPulse** across VS Code, Open VSX, Cursor, Claude Code, Codex, DeepSeek Harness (`dsh-pactpulse`), and Google Antigravity.
- 3-way static contract drift detector across Backend routes (Express, Fastify, Next.js App Router, NestJS, FastAPI, Go Gin) ↔ OpenAPI 3.x (JSON & YAML) ↔ Frontend callers (`fetch`, `axios`), reporting `0..100` sync score and `<pactpulse_brief>`.
- Local `.http` / REST & SSE request runner with chunk timeline and automatic `Authorization` / `x-api-key` secret masking.
- Deterministic ephemeral `127.0.0.1` OpenAPI mock server with schema fixtures and status overrides.
- 7-day full free trial, then one-time Pro purchase (¥49.9 / $24.9, no subscription).
