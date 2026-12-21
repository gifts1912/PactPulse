### Step 2: Debug `.http`, REST & SSE Streams Locally

Paste a cURL command or any `.http` text (`###` separators, `@name = value` variables, `{{$guid}}`) into PactPulse Studio or call `pactpulse_send_request`:

- Measures millisecond `latencyMs`
- Parses `text/event-stream` SSE frames into a live chunk timeline
- Masks `Authorization: Bearer ****` and `x-api-key: ****` headers automatically
