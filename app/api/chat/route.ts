import OpenAI from "openai";
import { getContent } from "@/lib/content";
import { buildPortfolioContext } from "@/lib/chat/context";
import { clientIp, rateLimit } from "@/lib/chat/rate-limit";
import { getResumeText } from "@/lib/chat/resume";

const MAX_MESSAGE_CHARS = 2_000;
const MAX_HISTORY_MESSAGES = 6;
const MAX_HISTORY_ITEM_CHARS = 1_000;

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      { error: "OpenAI API key is not configured." },
      { status: 500 }
    );
  }

  const limit = rateLimit(clientIp(request));
  if (!limit.ok) {
    return Response.json(
      { error: "Too many messages. Try again in a minute." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  let body: { message?: unknown; history?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON request." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!message) {
    return Response.json({ error: "Message is required." }, { status: 400 });
  }

  if (message.length > MAX_MESSAGE_CHARS) {
    return Response.json(
      { error: `Message must be ${MAX_MESSAGE_CHARS} characters or fewer.` },
      { status: 413 }
    );
  }

  const history = Array.isArray(body.history)
    ? body.history
        .filter(
          (item): item is { role: "user" | "assistant"; content: string } =>
            Boolean(item) &&
            typeof item === "object" &&
            "role" in item &&
            (item.role === "user" || item.role === "assistant") &&
            "content" in item &&
            typeof item.content === "string"
        )
        .slice(-MAX_HISTORY_MESSAGES)
        .map((item) => ({ ...item, content: item.content.slice(0, MAX_HISTORY_ITEM_CHARS) }))
    : [];

  // The client may include the just-submitted message in history; add it only once.
  if (history.at(-1)?.role === "user" && history.at(-1)?.content.trim() === message) {
    history.pop();
  }

  const [content, resumeText] = await Promise.all([getContent(), getResumeText()]);
  const systemPrompt = buildPortfolioContext(content, resumeText);
  const model = process.env.OPENAI_MODEL ?? "gpt-6-luna";

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  try {
    const completion = await client.chat.completions.create({
      model,
      max_completion_tokens: 512,
      messages: [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: message },
      ],
    });

    const reply =
      completion.choices[0]?.message?.content ??
      "Sorry, I couldn't generate a response.";

    return Response.json({ reply });
  } catch (error) {
    console.error("OpenAI chat error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to generate a response.";
    return Response.json({ error: message }, { status: 500 });
  }
}
