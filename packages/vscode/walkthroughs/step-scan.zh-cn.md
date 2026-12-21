### 第 1 步：一键扫描后端路由、OpenAPI 与前端调用方

在编辑器或 AI 对话框执行 **PactPulse: 立即检查三端契约漂移**，或发送：

```text
用 PactPulse 检查当前仓库的三端 API 契约漂移
```

PactPulse 在本机零成本静态扫描 Express、Fastify、Koa、Hono、Next.js、NestJS、Nitro、SvelteKit、FastAPI、Flask、Spring、Gin、Echo、Fiber、Chi 和 Go 标准库 路由、OpenAPI 3.x（JSON/YAML）与 `fetch` / `axios` 调用方，直接定位字段大小写漂移（`user_id` vs `userId`）、漏传必填参数及未处理 `409`/`422` 错误码，并给出 `0..100` 同步评分。
