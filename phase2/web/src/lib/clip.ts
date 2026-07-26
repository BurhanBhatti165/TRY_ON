/**
 * Client for the TryON CLIP embedding Space (Gradio API).
 *
 * Gradio's REST flow is two-step: POST the inputs to get an event_id, then
 * GET the result stream for that event. Both embed functions return a JSON
 * string like {"embedding": [...512 floats]} (or {"error": "..."}).
 */

const CLIP_URL = process.env.CLIP_SERVICE_URL;

async function callGradio(endpoint: string, input: string): Promise<number[]> {
  if (!CLIP_URL) throw new Error("CLIP_SERVICE_URL is not configured");

  const post = await fetch(`${CLIP_URL}/gradio_api/call/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: [input] }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!post.ok) throw new Error(`CLIP service error ${post.status}`);
  const { event_id: eventId } = await post.json();

  const result = await fetch(`${CLIP_URL}/gradio_api/call/${endpoint}/${eventId}`, {
    signal: AbortSignal.timeout(60_000),
  });
  if (!result.ok) throw new Error(`CLIP result error ${result.status}`);

  // Response is a server-sent-event stream; the payload is on a "data:" line
  const text = await result.text();
  const dataLine = text
    .split("\n")
    .find((l) => l.startsWith("data:") && l.includes("embedding"));
  if (!dataLine) {
    const err = text.split("\n").find((l) => l.startsWith("data:"));
    throw new Error(`CLIP returned no embedding: ${err ?? "empty response"}`);
  }

  const payload = JSON.parse(dataLine.slice(5).trim()); // ["{\"embedding\": ...}"]
  const parsed = JSON.parse(payload[0]);
  if (parsed.error) throw new Error(`CLIP: ${parsed.error}`);
  return parsed.embedding as number[];
}

export function embedText(text: string): Promise<number[]> {
  return callGradio("embed_text", text);
}

export function embedImage(imageBase64: string): Promise<number[]> {
  return callGradio("embed_image", imageBase64);
}
