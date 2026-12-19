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
      `The user message is speech-to-text output, ${final ? "a complete utterance" : "an unfinished fragment still being spoken"}. ` +
      `Line 1: only the code of the language it is spoken in, "${a}" or "${b}". ` +
      `Line 2: its natural translation into the other language. ` +
      `Translate only what is there; never finish an unfinished sentence; keep names and numbers; no quotes, notes or explanations.` +
      (context?.length ? `\nEarlier in this conversation: ${context.join(" / ")}` : ""),
    prompt: text,
  });
  return result.toTextStreamResponse({ headers: { "cache-control": "no-store" } });
}
