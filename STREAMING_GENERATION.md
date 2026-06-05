# Real-Time Progress for Tutorial 8 (Prokaryotic Genome Design)

## Overview

Tutorial 8 generates 6000 base pairs, which takes ~10 minutes. You can now see real-time progress updates showing:

- **Progress bar** - Visual representation
- **Percentage complete** - e.g., 16.7%
- **Generation speed** - e.g., 9.1 bases/sec
- **ETA** - Estimated time remaining in seconds

## Usage Options

### Option 1: Command Line Test Script

Run the test script to see real-time progress in your terminal:

```bash
cd /var/www/evo2/backend
python3 test_streaming_generation.py
```

**Example Output:**
```
======================================================================
Tutorial 8: Prokaryotic Genome Design - Real-time Progress
======================================================================
Prompt: ATGAACGAAAATCTGTTCGCTTCATTCATT...
Target length: 6000 bp
Temperature: 0.85
----------------------------------------------------------------------
[██████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░] 16.7% | 1000/6000 bp | 9.1 bp/s | ETA: 550s
```

### Option 2: Backend Logs

Watch progress in real-time from the backend logs:

```bash
tail -f /var/www/evo2/backend/logs/backend.log | grep "Generated"
```

**Example Log Output:**
```
2026-02-04 01:48:55 - INFO - Generated 100/6000 bases (1.7%) - 12.0 bases/sec
2026-02-04 01:49:06 - INFO - Generated 200/6000 bases (3.3%) - 10.4 bases/sec
2026-02-04 01:49:17 - INFO - Generated 300/6000 bases (5.0%) - 9.8 bases/sec
2026-02-04 01:50:48 - INFO - Generated 1100/6000 bases (18.3%) - 9.1 bases/sec
```

Progress is logged every **100 bases** (~10-12 seconds per update).

### Option 3: API Endpoint (Server-Sent Events)

Use the new streaming endpoint for programmatic access:

**Endpoint:** `POST /api/generate/stream`

**Request Body:**
```json
{
  "prompt": "ATGAACGAAAATCTGTTCGCTTCATTCATTGCCCCCACAATCCTAG",
  "length": 6000,
  "temperature": 0.85,
  "top_k": 50,
  "num_sequences": 1
}
```

**Response:** Server-Sent Events (SSE) stream

**Event Types:**
- `progress` - Periodic updates during generation
- `complete` - Final result with generated sequence
- `error` - If generation fails

**Progress Event Data:**
```json
{
  "current": 1000,
  "total": 6000,
  "percent": 16.7,
  "speed": 9.1,
  "eta_seconds": 550,
  "elapsed": 109.2
}
```

**Complete Event Data:**
```json
{
  "sequence": "ATGAACG...",
  "length": 6000,
  "generation_time_ms": 660000,
  "prompt": "ATGAACG...",
  "parameters": {
    "temperature": 0.85,
    "top_k": 50,
    "prompt_length": 47
  }
}
```

### Option 4: Frontend Integration (Coming Soon)

The frontend will be updated to use the streaming endpoint and display real-time progress in the UI.

## Performance Notes

- **Generation Speed**: ~9-12 bases/second on GB10 GPU
- **Tutorial 8 Duration**: ~9-10 minutes for 6000bp
- **Tutorial 2 Duration**: ~30-40 seconds for 200bp
- **Progress Updates**: Every 100 bases (~10-12 seconds)

## Troubleshooting

### "Connection refused" error

**Cause:** Backend is still loading the EVO2 model (~30-60 seconds after restart)

**Solution:** Wait for model to load, then check:
```bash
curl http://localhost:5536/health
```

Look for `"ready": true` in the response.

### Progress stops/hangs

**Cause:** Server is single-threaded; generation blocks other requests

**Solution:** This is expected behavior. Wait for current generation to complete, or implement async generation (future enhancement).

### No progress in logs

**Cause:** Log level may be set too high

**Solution:** Ensure `LOG_LEVEL=INFO` in `/var/www/evo2/backend/.env`, then restart:
```bash
./start_app.sh backend restart
```

## API Documentation

View full API documentation at:
- **Interactive Docs:** http://localhost:5536/api/docs
- **ReDoc:** http://localhost:5536/api/redoc

Look for the `/api/generate/stream` endpoint under "generation" tag.

## Example: Using cURL

```bash
curl -N -X POST http://localhost:5536/api/generate/stream \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "ATGAACGAAAATCTGTTCGCTTCATTCATTGCCCCCACAATCCTAG",
    "length": 6000,
    "temperature": 0.85,
    "top_k": 50,
    "num_sequences": 1
  }'
```

The `-N` flag prevents buffering for real-time SSE streaming.

## Example: Using JavaScript/TypeScript

```typescript
const response = await fetch('/api/generate/stream', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    prompt: 'ATGAACGAAAATCTGTTCGCTTCATTCATTGCCCCCACAATCCTAG',
    length: 6000,
    temperature: 0.85,
    top_k: 50,
    num_sequences: 1
  })
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { value, done } = await reader.read();
  if (done) break;

  const chunk = decoder.decode(value);
  const lines = chunk.split('\n');

  for (const line of lines) {
    if (line.startsWith('event:')) {
      const eventType = line.split(':', 2)[1].trim();
    } else if (line.startsWith('data:')) {
      const data = JSON.parse(line.split(':', 2)[1].trim());

      if (eventType === 'progress') {
        console.log(`Progress: ${data.percent}% (${data.current}/${data.total} bp)`);
      } else if (eventType === 'complete') {
        console.log('Generation complete!', data);
      }
    }
  }
}
```

## Future Enhancements

1. **Async Generation** - Use Celery/background workers to avoid blocking
2. **WebSocket Support** - Bidirectional communication for pause/cancel
3. **Frontend UI** - Progress bar in web interface
4. **Batch Progress** - Track multiple sequences simultaneously
5. **Checkpointing** - Resume interrupted generations
