# 接口调试与前后端联调 · PactPulse (`dsh-pactpulse`)

接口调试与前后端联调：本机对比后端路由（Express、Spring、Gin 等）、OpenAPI 接口文档与前端调用，标出字段不一致、漏传参数等 7 类问题；可发 .http、cURL、SSE 请求，一键起接口Mock服务，数据不出本机（DeepSeek Harness 版）。

- **三端检查**：读后端路由（Express、Fastify、Koa、Hono、Next.js、NestJS、Nitro、SvelteKit、FastAPI、Flask、Spring、Gin、Echo、Fiber、Chi、Go 标准库）、OpenAPI 3.x / Swagger 2.0 文档和前端调用，给出同步分、每处问题的文件行号和改法，并能一键复制成给智能体的简报
- **接口调试**：发 .http 请求和粘贴来的 cURL，支持变量、引用上一个请求的响应、SSE 事件流
- **接口Mock**：用接口文档或录到的响应在 127.0.0.1 起服务，本机网页可直接调用

- 解析和运行都在本机，不调用大模型；请求头里的密钥显示和存盘时都遮掉
- 支持右侧栏内嵌工作台、内置 `pactpulse` 技能与 `/pactpulse` 快捷指令
- 扫描、查漂移、发请求、历史和 Mock 响应预览免费，不限次，无需登录；用自己的接口启动 Mock 服务需要 Pro：¥19.9 终身买断（微信支付），海外 $5 终身买断，7 天无理由退款

官网：https://zhiyuanv.com/pactpulse.html

点右侧栏的“+”，再点 **PactPulse** 卡片，不用先打开文件就能进来。
