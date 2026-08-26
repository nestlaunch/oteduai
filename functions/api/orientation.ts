import { scanIdentifiers } from "../_shared/privacy-scan";
import { requireSession } from "../_shared/auth";
import { getAppProfile } from "../_shared/workspace";

type PagesContext = { request: Request; env: CloudflareEnv };
type GeminiResponse = { candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>; error?: { message?: string } };
type OrientationPromptResponse = { prompts: string[]; note: string };
type MohoSortEntry = { phrase: string; category: string };

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" } });
}

function stringList(value: unknown, maximum: number, itemLimit: number) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string").slice(0, maximum).map((item) => item.trim().slice(0, itemLimit))
    : [];
}

function extractText(response: GeminiResponse) {
  return response.candidates?.flatMap((candidate) => candidate.content?.parts ?? []).filter((part) => part.thought !== true && typeof part.text === "string").map((part) => part.text?.trim()).filter(Boolean).join("\n");
}

function parsePrompts(value: string): OrientationPromptResponse | null {
  try {
    const parsed = JSON.parse(value.replace(/^```json\s*/i, "").replace(/\s*```$/, "")) as Partial<OrientationPromptResponse>;
    if (!Array.isArray(parsed.prompts) || typeof parsed.note !== "string") return null;
    const prompts = parsed.prompts.filter((prompt): prompt is string => typeof prompt === "string" && prompt.trim().length > 0).slice(0, 3).map((prompt) => prompt.trim().slice(0, 360));
    return prompts.length >= 2 ? { prompts, note: parsed.note.trim().slice(0, 500) } : null;
  } catch { return null; }
}

function mohoSortEntries(value: unknown): MohoSortEntry[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 15).flatMap((item): MohoSortEntry[] => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const record = item as Record<string, unknown>;
    const phrase = typeof record.phrase === "string" ? record.phrase.trim().slice(0, 220) : "";
    const category = typeof record.category === "string" ? record.category.trim().slice(0, 60) : "";
    return phrase && category ? [{ phrase, category }] : [];
  });
}

function fallbackPrompts(questions: string[], sortEntries: MohoSortEntry[], reason: string): OrientationPromptResponse {
  const populatedCategories = [...new Set(sortEntries.map((entry) => entry.category))];
  const categoryConnection = populatedCategories.length >= 2
    ? `You placed ideas under ${populatedCategories[0]} and ${populatedCategories[1]}. How might those two areas influence each other in a person's return-to-work journey?`
    : `Looking at what you wrote about “${questions[0].slice(0, 90)}”, what other MOHO area might interact with that idea?`;
  console.warn(JSON.stringify({ event: "orientation_prompt_fallback", reason }));
  return {
    prompts: [
      categoryConnection,
      "Which phrase was hardest to place on the MOHO board, and what made it overlap or remain uncertain?",
      "What is one idea or uncertainty from these answers that you would most like your clinical educator to understand or help you explore?",
    ],
    note: "The AI response could not be used this time, so the companion has provided neutral organising prompts instead. Your own answers remain unchanged and primary.",
  };
}

export async function onRequest(context: PagesContext) {
  if (context.request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const session = await requireSession(context.env, context.request);
  if (!session) return json({ error: "Sign in to continue." }, 401);
  const profile = await getAppProfile(context.env.DB, session.user.id);
  if (profile?.role !== "student" || profile.team !== "octave") return json({ error: "This orientation is available to OcTAVE students." }, 403);
  let body: Record<string, unknown>;
  try { body = await context.request.json() as Record<string, unknown>; } catch { return json({ error: "Invalid request." }, 400); }

  const questions = stringList(body.questions, 10, 500);
  const answers = stringList(body.answers, 10, 3_000);
  const sortEntries = mohoSortEntries(body.mohoSort);
  if (questions.length < 5 || questions.length !== answers.length || answers.some((answer) => !answer)) return json({ error: "Complete all orientation questions and case studies first." }, 400);
  if (scanIdentifiers(answers.join("\n")).highestRisk === "high") return json({ error: "Keep this pre-placement reflection general and remove identifying patient information." }, 422);

  const apiKey = context.env.GEMINI_API_KEY?.trim();
  const model = context.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash";
  const baseUrl = (context.env.GEMINI_BASE_URL?.trim() || "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, "");
  if (!apiKey || apiKey.startsWith("replace_with_")) return json(fallbackPrompts(questions, sortEntries, "ai_not_configured"));

  const numberedAnswers = questions.map((question, index) => `#${index + 1} ${question}\nStudent's own words: ${answers[index]}`).join("\n\n");
  const instructions = [
    "You are a warm pre-placement orientation companion for an occupational therapy student entering a Singapore mental-health placement.",
    "This is an ungraded interactive welcome activity, not an assessment. Do not score, grade, judge readiness, infer competence, or say that learning has occurred.",
    "The student's own words must remain primary. Do not rewrite, summarise, explain concepts, supply answers, or produce submission-ready prose.",
    "Generate two or three open questions that help the student organise what they already wrote. Each question should do one useful job: connect two of their ideas, distinguish an assumption from something they want to observe, identify a gap or uncertainty, or name what they may want to discuss with their clinical educator.",
    "The student has provisionally sorted their own phrases into MOHO areas. Use that sort to ask about connections or overlaps, but do not correct, score or reclassify it.",
    "Never refer to a response only by a question number. Name the recognisable topic, MOHO area, or a short phrase so the student does not have to remember what a number means.",
    "Refer gently to the student's ideas without evaluating them. Do not introduce a correct answer, new clinical claims, patient-specific advice, or MCQs.",
    "The note should reassure them that AI is only helping to arrange their thinking and that their final package will keep their wording with minimal formatting.",
    "Return only JSON matching the supplied schema.",
  ].join(" ");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);
  try {
    const response = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: { parts: [{ text: instructions }] },
        contents: [{ role: "user", parts: [{ text: `${numberedAnswers}\n\nStudent's provisional MOHO sort:\n${sortEntries.length ? sortEntries.map((entry) => `${entry.category}: ${entry.phrase}`).join("\n") : "Not provided."}` }] }],
        generationConfig: {
          maxOutputTokens: 700,
          responseMimeType: "application/json",
          responseJsonSchema: {
            type: "object",
            additionalProperties: false,
            required: ["prompts", "note"],
            properties: {
              prompts: { type: "array", minItems: 2, maxItems: 3, items: { type: "string" } },
              note: { type: "string" },
            },
          },
        },
      }),
    });
    const result = await response.json() as GeminiResponse;
    if (!response.ok) return json(fallbackPrompts(questions, sortEntries, `provider_${response.status}`));
    const parsed = parsePrompts(extractText(result) ?? "");
    if (!parsed) return json(fallbackPrompts(questions, sortEntries, "incomplete_provider_response"));
    return json(parsed);
  } catch (error) {
    return json(fallbackPrompts(questions, sortEntries, error instanceof Error && error.name === "AbortError" ? "provider_timeout" : "provider_request_failed"));
  } finally {
    clearTimeout(timeout);
  }
}
