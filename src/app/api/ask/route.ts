import knowledgeBase from "@/generated/knowledge-base.json";
import { NextResponse } from "next/server";

type ConversationMessage = {
  role: "student" | "companion";
  text: string;
};

type KnowledgeChunk = (typeof knowledgeBase.chunks)[number];

type Source = {
  title: string;
  path: string;
};

type OpenAIResponse = {
  output?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
  error?: {
    message?: string;
  };
};

const stopWords = new Set([
  "about", "after", "again", "also", "and", "are", "before", "being", "can",
  "could", "for", "from", "have", "help", "how", "into", "more", "should",
  "that", "the", "their", "them", "then", "there", "these", "they", "this",
  "through", "what", "when", "where", "which", "with", "would", "your",
]);

function tokenize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((term) => term.length > 2 && !stopWords.has(term));
}

function rankChunks(question: string) {
  const terms = [...new Set(tokenize(question))];
  const ranked = knowledgeBase.chunks
    .map((chunk) => {
      const title = chunk.title.toLowerCase();
      const content = chunk.content.toLowerCase();
      const score = terms.reduce((total, term) => {
        const titleScore = title.includes(term) ? 8 : 0;
        const matches = content.match(new RegExp(`\\b${term}\\b`, "g"))?.length ?? 0;
        return total + titleScore + Math.min(matches, 5);
      }, 0);
      return { chunk, score };
    })
    .sort((left, right) => right.score - left.score);

  const selected: KnowledgeChunk[] = [];
  const perSource = new Map<string, number>();

  for (const item of ranked) {
    if (selected.length >= 5) break;
    if (item.score === 0 && selected.length > 0) break;
    const count = perSource.get(item.chunk.source) ?? 0;
    if (count >= 2) continue;
    selected.push(item.chunk);
    perSource.set(item.chunk.source, count + 1);
  }

  return selected.length > 0 ? selected : knowledgeBase.chunks.slice(0, 3);
}

function extractText(response: OpenAIResponse) {
  return response.output
    ?.filter((item) => item.type === "message")
    .flatMap((item) => item.content ?? [])
    .filter((item) => item.type === "output_text" && typeof item.text === "string")
    .map((item) => item.text?.trim())
    .filter(Boolean)
    .join("\n\n");
}

function validHistory(value: unknown): ConversationMessage[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is ConversationMessage =>
      typeof item === "object" &&
      item !== null &&
      (item.role === "student" || item.role === "companion") &&
      typeof item.text === "string",
    )
    .slice(-6)
    .map((item) => ({ ...item, text: item.text.slice(0, 1_200) }));
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question || question.length > 700) {
    return NextResponse.json({ error: "Enter a training question of up to 700 characters." }, { status: 400 });
  }
  if (body.confirmedNoPatientInfo !== true) {
    return NextResponse.json({ error: "Confirm that the question contains no patient information." }, { status: 400 });
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-5-mini";
  const baseUrl = (process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/$/, "");

  if (!apiKey || apiKey.startsWith("replace_with_")) {
    return NextResponse.json(
      { error: "AI is not configured yet. Add the server API key and restart the app." },
      { status: 503 },
    );
  }

  const chunks = rankChunks(question);
  const sources: Source[] = [...new Map(
    chunks.map((chunk) => [chunk.source, { title: chunk.title, path: chunk.source }]),
  ).values()];
  const sourceContext = chunks
    .map((chunk, index) => `[${index + 1}] ${chunk.title}\nSource: ${chunk.source}\n${chunk.content}`)
    .join("\n\n---\n\n");
  const history = validHistory(body.messages)
    .map((message) => `${message.role === "student" ? "Student" : "Companion"}: ${message.text}`)
    .join("\n");

  const instructions = [
    "You are an educational companion for occupational therapy students at IMH Singapore.",
    "Use only the approved source excerpts supplied in the user message. Do not invent local workflows, policies, or clinical facts.",
    "Help the student reason by asking focused questions and offering concise scaffolding. Do not make patient-specific decisions or replace clinical supervision.",
    "The app must not be used for patient information. If the text appears to include identifiable patient information, stop and ask the student to remove it.",
    "When the sources are insufficient, say so clearly and suggest checking with a clinical educator.",
    "Cite factual claims using the supplied source numbers, for example [1]. Keep the response under 220 words.",
  ].join(" ");
  const input = [
    history ? `Recent conversation:\n${history}\n` : "",
    `Current student question:\n${question}`,
    `Approved source excerpts:\n${sourceContext}`,
  ].filter(Boolean).join("\n\n");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);

  try {
    const aiResponse = await fetch(`${baseUrl}/responses`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        instructions,
        input,
        max_output_tokens: 500,
        store: false,
      }),
      cache: "no-store",
      signal: controller.signal,
    });
    const result = await aiResponse.json() as OpenAIResponse;

    if (!aiResponse.ok) {
      console.error("OpenAI request failed", aiResponse.status, result.error?.message?.slice(0, 300));
      return NextResponse.json({ error: "The AI service could not answer right now. Please try again." }, { status: 502 });
    }

    const answer = extractText(result);
    if (!answer) {
      return NextResponse.json({ error: "The AI service returned an empty response. Please try again." }, { status: 502 });
    }

    return NextResponse.json({ answer, sources });
  } catch (error) {
    console.error("AI request error", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json(
      { error: error instanceof Error && error.name === "AbortError" ? "The AI response timed out. Please try again." : "The AI service is unavailable right now." },
      { status: 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
