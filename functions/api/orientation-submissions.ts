import { requireSession } from "../_shared/auth";
import { cleanText, json, readJsonObject } from "../_shared/http";
import { scanIdentifiers } from "../_shared/privacy-scan";
import { getAppProfile } from "../_shared/workspace";

type OrientationEntry = { question: string; answer: string };
type OrientationSortEntry = { phrase: string; sourceQuestion: string; category: string };
type OrientationSubmission = {
  title: string;
  statement: string;
  responses: OrientationEntry[];
  mohoSort: OrientationSortEntry[];
  organisingResponses: OrientationEntry[];
  aiUseNote: string;
};

function sortEntries(value: unknown): OrientationSortEntry[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 15).flatMap((item): OrientationSortEntry[] => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const record = item as Record<string, unknown>;
    const phrase = cleanText(record.phrase, 220);
    const sourceQuestion = cleanText(record.sourceQuestion, 500);
    const category = cleanText(record.category, 60);
    return phrase && sourceQuestion && category ? [{ phrase, sourceQuestion, category }] : [];
  });
}

type OrientationRow = {
  id: string;
  placement_id: string;
  student_id: string;
  student_name: string;
  educator_id: string;
  educator_name: string;
  cpe_block: string;
  content_json: string;
  sent_at: string;
  updated_at: string;
};

function entries(value: unknown, minimum: number, maximum: number): OrientationEntry[] | null {
  if (!Array.isArray(value) || value.length < minimum || value.length > maximum) return null;
  const parsed = value.map((item): OrientationEntry | null => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const record = item as Record<string, unknown>;
    const question = cleanText(record.question, 500);
    const answer = cleanText(record.answer, 3_000);
    return question && answer ? { question, answer } : null;
  });
  return parsed.every((item): item is OrientationEntry => item !== null) ? parsed : null;
}

function submission(value: Record<string, unknown>): OrientationSubmission | null {
  const responses = entries(value.responses, 5, 10);
  const organisingResponses = entries(value.organisingResponses, 2, 3);
  if (!responses || !organisingResponses) return null;
  return {
    title: cleanText(value.title, 120) || "My pre-placement orientation",
    statement: cleanText(value.statement, 500),
    responses,
    mohoSort: sortEntries(value.mohoSort),
    organisingResponses,
    aiUseNote: cleanText(value.aiUseNote, 500),
  };
}

export const onRequest: PagesFunction<CloudflareEnv> = async (context) => {
  try {
    const session = await requireSession(context.env, context.request);
    if (!session) return json({ error: "Sign in to continue." }, 401);
    const profile = await getAppProfile(context.env.DB, session.user.id);
    if (!profile) return json({ error: "Complete your account profile first." }, 409);

    if (context.request.method === "GET") {
      const ownershipField = profile.role === "student" ? "submission.student_id" : "placement.educator_id";
      const rows = await context.env.DB.prepare(`
        SELECT submission.id, submission.placement_id, submission.student_id,
          student.name AS student_name, placement.educator_id, educator.name AS educator_name,
          placement.cpe_block, submission.content_json, submission.sent_at, submission.updated_at
        FROM orientation_submissions submission
        JOIN placements placement ON placement.id = submission.placement_id
        JOIN "user" student ON student.id = submission.student_id
        JOIN "user" educator ON educator.id = placement.educator_id
        WHERE ${ownershipField} = ?1
        ORDER BY submission.updated_at DESC
      `).bind(session.user.id).all<OrientationRow>();
      return json({ submissions: rows.results });
    }

    if (context.request.method !== "POST") return json({ error: "Method not allowed." }, 405);
    if (profile.role !== "student") return json({ error: "Only a student can share an orientation." }, 403);
    const body = await readJsonObject(context.request, 45_000);
    if (!body) return json({ error: "Invalid orientation submission." }, 400);
    const content = submission(body);
    if (!content) return json({ error: "Complete the orientation and organising questions before sharing." }, 400);
    const sharedText = [...content.responses, ...content.organisingResponses].map((entry) => `${entry.question}\n${entry.answer}`).concat(content.mohoSort.map((entry) => `${entry.category}\n${entry.phrase}`)).join("\n\n");
    if (scanIdentifiers(sharedText).highestRisk === "high") return json({ error: "Remove likely identifying patient information before sharing with your CE." }, 422);

    const placement = await context.env.DB.prepare("SELECT id FROM placements WHERE student_id = ?1 AND status = 'active'")
      .bind(session.user.id).first<{ id: string }>();
    if (!placement) return json({ error: "Connect to your clinical educator before sharing this orientation." }, 409);
    const existing = await context.env.DB.prepare("SELECT id FROM orientation_submissions WHERE placement_id = ?1 AND student_id = ?2")
      .bind(placement.id, session.user.id).first<{ id: string }>();
    const submissionId = existing?.id ?? crypto.randomUUID();
    await context.env.DB.batch([
      context.env.DB.prepare(`
        INSERT INTO orientation_submissions (id, placement_id, student_id, content_json)
        VALUES (?1, ?2, ?3, ?4)
        ON CONFLICT(placement_id, student_id) DO UPDATE SET
          content_json = excluded.content_json, updated_at = CURRENT_TIMESTAMP
      `).bind(submissionId, placement.id, session.user.id, JSON.stringify(content)),
      context.env.DB.prepare("INSERT INTO workspace_audit_events (id, actor_id, placement_id, action, target_id) VALUES (?1, ?2, ?3, 'orientation_shared', ?4)")
        .bind(crypto.randomUUID(), session.user.id, placement.id, submissionId),
    ]);
    return json({ submissionId, status: "shared" }, existing ? 200 : 201);
  } catch (error) {
    console.error(JSON.stringify({ event: "orientation_submission_failed", message: error instanceof Error ? error.message : "Unknown error" }));
    return json({ error: "The orientation could not be shared right now." }, 500);
  }
};
