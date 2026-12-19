import { streamText } from "ai";

const NAMES: Record<string, string> = { en: "English", pl: "Polish", de: "German", es: "Spanish" };

/* Streams "<code>\n<translation>" for a (possibly unfinished) fragment of live speech. The first line says which
   of the two languages was spoken; the rest is the translation into the other one, streamed token by token. */
export async function POST(req: Request) {
  const { text, a, b, final, context } = (await req.json()) as { text: string; a: string; b: string; final?: boolean; context?: string[] };
  if (!text || !NAMES[a] || !NAMES[b] || text.length > 2000) return new Response("bad request", { status: 400 });
  const result = streamText({
    model: "anthropic/claude-haiku-5.5",
    temperature: 0,
    maxOutputTokens: 400,
    system:
      `You are a live interpreter between ${NAMES[a]} (${a}) and ${NAMES[b]} (${b}). ` +
      `The user message is speech-to-text output, ${final ? "a complete utterance" : "an unfinished fragment that is still being spoken"}. ` +
      `Reply with exactly two lines and nothing else.\n` +
      `Line 1: the code of the language the input is in: ${a} or ${b}.\n` +
      `Line 2: the translation into the other language.\n` +
      `Never repeat the input. Never add words the speaker has not said yet; an unfinished fragment gets an unfinished translation. ` +
      `Keep names and numbers. No quotes, notes or explanations.\n` +
      `Example (en/pl, unfinished): "Hi, do you have something for a sore" -> "en\nDzień dobry, czy ma pani coś na ból"\n` +
      `Example (en/pl, complete): "Spray działa od razu." -> "pl\nThe spray works right away."` +
      (context?.length ? `\nEarlier in this conversation (for context only, do not translate): ${context.join(" / ")}` : ""),
    prompt: text,
  });
  return result.toTextStreamResponse({ headers: { "cache-control": "no-store" } });
}
