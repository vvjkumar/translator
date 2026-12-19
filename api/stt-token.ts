import { gateway } from "@ai-sdk/gateway";

/* Mints a single-use, short-lived client secret so the app can open the AI Gateway streaming-transcription
   WebSocket directly (lowest latency) without ever holding the Gateway credential. On Vercel the credential
   is the project's OIDC token; locally it is AI_GATEWAY_API_KEY. */
export async function POST() {
  try {
    const { token, url, expiresAt } = await gateway.experimental_transcription.getToken({
      model: "elevenlabs/scribe-v2-realtime",
      expiresAfterSeconds: 120,
    });
    return Response.json({ token, url, expiresAt }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "token failed" }, { status: 502 });
  }
}
