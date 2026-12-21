### 第 2 步：本地 `.http` / REST 与 SSE 流式接口调试

在 PactPulse 工作台粘贴 cURL 命令或 `.http` 文本（支持 `###` 分隔、`@名字 = 值` 变量、`{{$guid}}`），或调用 `pactpulse_send_request`：

- 精准记录请求耗时（`latencyMs`）
- 自动解析 `text/event-stream` SSE 事件块并生成时间轴
- 自动脱敏 `Authorization: Bearer ****` 与 `x-api-key: ****` 请求头
