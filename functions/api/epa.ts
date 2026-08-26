import { requireSession } from "../_shared/auth";
import { cleanText, json, readJsonObject } from "../_shared/http";
import { entrustmentLevels, epaIds, getAppProfile } from "../_shared/workspace";
import { scanIdentifiers } from "../_shared/privacy-scan";
import { epaDefinitions } from "../../src/lib/case-workspace";

type EpaRow = {
  encounter_id: string;
  client_record_id: string;
  placement_id: string;
  student_id: string;
  student_name: string;
  educator_id: string;
  educator_name: string;
  cpe_block: string;
  code: string;
  occurred_on: string;
  case_category: string;
  note: string;
  status: string;
  submitted_at: string;
  updated_at: string;
  epa_id: string;
  student_level: string | null;
  student_feedback: string;
  student_updated_at: string;
  ce_level: string | null;
  ce_feedback: string;
  ce_author_id: string | null;
  ce_updated_at: string | null;
  assessment_methods: string;
  method_ratings: string;
  ce_signature_data: string | null;
  ce_signed_by: string | null;
  ce_signed_at: string | null;
};

type StudentReviewInput = { epaId: string; studentLevel: string | null; studentFeedback: string; ceFeedback: string; assessmentMethods: string[]; methodRatings: Record<string, string> };

const methodsByEpa = new Map(epaDefinitions.map((epa) => [epa.id, new Set<string>(epa.assessmentMethods)]));

function studentReviews(value: unknown): StudentReviewInput[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 5) return null;
  const parsed = value.map((item): StudentReviewInput | null => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const record = item as Record<string, unknown>;
    const epaId = cleanText(record.epaId, 60);
    const methods = Array.isArray(record.assessmentMethods)
      ? [...new Set(record.assessmentMethods.map((item) => cleanText(item, 80)).filter(Boolean))]
      : [];
    const allowedMethods = methodsByEpa.get(epaId);
    const rawRatings = record.methodRatings;
    if (!epaIds.has(epaId) || !allowedMethods || methods.length < 1 || methods.some((method) => !allowedMethods.has(method)) || !rawRatings || typeof rawRatings !== "object" || Array.isArray(rawRatings)) return null;
    const methodRatings = Object.fromEntries(methods.map((method) => [method, cleanText((rawRatings as Record<string, unknown>)[method], 5)]));
    if (Object.values(methodRatings).some((level) => !entrustmentLevels.has(level) || !level)) return null;
    const levels = [...new Set(Object.values(methodRatings))];
    return { epaId, studentLevel: levels.length === 1 ? levels[0] : null, studentFeedback: cleanText(record.studentFeedback, 1000), ceFeedback: cleanText(record.ceFeedback, 1000), assessmentMethods: methods, methodRatings };
  });
  return parsed.every((item): item is StudentReviewInput => item !== null) ? parsed : null;
}

export const onRequest: PagesFunction<CloudflareEnv> = async (context) => {
  try {
    const session = await requireSession(context.env, context.request);
    if (!session) return json({ error: "Sign in to continue." }, 401);
    const profile = await getAppProfile(context.env.DB, session.user.id);
    if (!profile) return json({ error: "Complete your account profile first." }, 409);

    if (context.request.method === "GET") {
      const ownershipField = profile.role === "student" ? "encounter.student_id" : "placement.educator_id";
      const rows = await context.env.DB.prepare(`
        SELECT encounter.id AS encounter_id, encounter.client_record_id, encounter.placement_id,
          encounter.student_id, student.name AS student_name,
          placement.educator_id, educator.name AS educator_name, placement.cpe_block,
          encounter.code, encounter.occurred_on, encounter.case_category, encounter.note,
          encounter.status, encounter.submitted_at, encounter.updated_at,
          review.epa_id, review.student_level, review.student_feedback, review.student_updated_at,
          review.ce_level, review.ce_feedback, review.ce_author_id, review.ce_updated_at,
          review.assessment_methods, review.method_ratings, encounter.ce_signature_data, encounter.ce_signed_by, encounter.ce_signed_at
        FROM epa_encounters encounter
        JOIN placements placement ON placement.id = encounter.placement_id
        JOIN "user" student ON student.id = encounter.student_id
        JOIN "user" educator ON educator.id = placement.educator_id
        JOIN epa_reviews review ON review.encounter_id = encounter.id
        WHERE ${ownershipField} = ?1
        ORDER BY encounter.submitted_at DESC, review.epa_id ASC
      `).bind(session.user.id).all<EpaRow>();
      return json({ encounters: rows.results });
    }

    if (context.request.method !== "POST") return json({ error: "Method not allowed." }, 405);
    const body = await readJsonObject(context.request, 30_000);
    if (!body) return json({ error: "Invalid EPA request." }, 400);
    const action = cleanText(body.action, 30);

    if (action === "delete") {
      if (profile.role !== "student") return json({ error: "Only the student who submitted an EPA encounter can delete it." }, 403);
      const clientRecordId = cleanText(body.clientRecordId, 80);
      if (!clientRecordId) return json({ error: "Choose a valid EPA encounter to delete." }, 400);
      const existing = await context.env.DB.prepare(`
        SELECT id, placement_id FROM epa_encounters
        WHERE student_id = ?1 AND client_record_id = ?2
      `).bind(session.user.id, clientRecordId).first<{ id: string; placement_id: string }>();
      if (!existing) return json({ status: "deleted" });
      await context.env.DB.batch([
        context.env.DB.prepare("DELETE FROM epa_encounters WHERE id = ?1 AND student_id = ?2").bind(existing.id, session.user.id),
        context.env.DB.prepare("INSERT INTO workspace_audit_events (id, actor_id, placement_id, action, target_id) VALUES (?1, ?2, ?3, 'epa_deleted', ?4)")
          .bind(crypto.randomUUID(), session.user.id, existing.placement_id, existing.id),
      ]);
      return json({ status: "deleted" });
    }

    if (action === "submit") {
      if (profile.role !== "student") return json({ error: "Only a student can submit an EPA encounter." }, 403);
      const clientRecordId = cleanText(body.clientRecordId, 80);
      const code = cleanText(body.code, 30);
      const occurredOn = cleanText(body.occurredOn, 10);
      const caseCategory = cleanText(body.caseCategory, 20);
      const note = cleanText(body.note, 800);
      const reviews = studentReviews(body.reviews);
      if (!clientRecordId || !code || !/^\d{4}-\d{2}-\d{2}$/.test(occurredOn) || !["routine", "non-routine", "not-set"].includes(caseCategory) || !reviews) {
        return json({ error: "Complete the encounter details and select at least one valid EPA." }, 400);
      }
      const privacyText = [note, ...reviews.flatMap((review) => [review.studentFeedback, review.ceFeedback])].join("\n");
      if (scanIdentifiers(privacyText).highestRisk === "high") return json({ error: "Remove likely identifying information before sharing with your CE." }, 422);

      const placement = await context.env.DB.prepare("SELECT id FROM placements WHERE student_id = ?1 AND status = 'active'")
        .bind(session.user.id).first<{ id: string }>();
      if (!placement) return json({ error: "Connect to your clinical educator before sharing an EPA encounter." }, 409);
      const existing = await context.env.DB.prepare("SELECT id FROM epa_encounters WHERE student_id = ?1 AND client_record_id = ?2")
        .bind(session.user.id, clientRecordId).first<{ id: string }>();
      const encounterId = existing?.id ?? crypto.randomUUID();

      const statements = [
        context.env.DB.prepare(`
          INSERT INTO epa_encounters (id, client_record_id, placement_id, student_id, code, occurred_on, case_category, note)
          VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
          ON CONFLICT(student_id, client_record_id) DO UPDATE SET
            placement_id = excluded.placement_id, code = excluded.code, occurred_on = excluded.occurred_on,
            case_category = excluded.case_category, note = excluded.note, status = 'submitted',
            ce_signature_data = NULL, ce_signed_by = NULL, ce_signed_at = NULL, updated_at = CURRENT_TIMESTAMP
        `).bind(encounterId, clientRecordId, placement.id, session.user.id, code, occurredOn, caseCategory, note),
        context.env.DB.prepare("DELETE FROM epa_reviews WHERE encounter_id = ?1").bind(encounterId),
        ...reviews.map((review) => context.env.DB.prepare(`
          INSERT INTO epa_reviews (encounter_id, epa_id, student_level, student_feedback, ce_feedback, assessment_methods, method_ratings)
          VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
          ON CONFLICT(encounter_id, epa_id) DO UPDATE SET
            student_level = excluded.student_level,
            student_feedback = excluded.student_feedback,
            ce_feedback = excluded.ce_feedback,
            assessment_methods = excluded.assessment_methods,
            method_ratings = excluded.method_ratings,
            ce_level = NULL, ce_author_id = NULL, ce_updated_at = NULL,
            student_updated_at = CURRENT_TIMESTAMP
        `).bind(encounterId, review.epaId, review.studentLevel, review.studentFeedback, review.ceFeedback, JSON.stringify(review.assessmentMethods), JSON.stringify(review.methodRatings))),
        context.env.DB.prepare("INSERT INTO workspace_audit_events (id, actor_id, placement_id, action, target_id) VALUES (?1, ?2, ?3, 'epa_submitted', ?4)")
          .bind(crypto.randomUUID(), session.user.id, placement.id, encounterId),
      ];
      await context.env.DB.batch(statements);
      return json({ encounterId, status: "submitted" }, existing ? 200 : 201);
    }

    if (action === "review") {
      if (profile.role !== "clinical-educator") return json({ error: "Only the linked clinical educator can review an EPA encounter." }, 403);
      const encounterId = cleanText(body.encounterId, 80);
      const epaId = cleanText(body.epaId, 60);
      const ceFeedback = cleanText(body.ceFeedback, 1000);
      const rawMethodRatings = body.methodRatings;
      if (!encounterId || !epaIds.has(epaId) || !rawMethodRatings || typeof rawMethodRatings !== "object" || Array.isArray(rawMethodRatings)) return json({ error: "Choose a valid rating for every assessment method." }, 400);
      if (scanIdentifiers(ceFeedback).highestRisk === "high") return json({ error: "Remove likely identifying information before sharing feedback." }, 422);

      const owned = await context.env.DB.prepare(`
        SELECT encounter.placement_id, review.assessment_methods
        FROM epa_encounters encounter
        JOIN placements placement ON placement.id = encounter.placement_id
        JOIN epa_reviews review ON review.encounter_id = encounter.id AND review.epa_id = ?3
        WHERE encounter.id = ?1 AND placement.educator_id = ?2 AND placement.status = 'active'
      `).bind(encounterId, session.user.id, epaId).first<{ placement_id: string; assessment_methods: string }>();
      if (!owned) return json({ error: "This encounter is not in your active placement list." }, 403);
      let assessmentMethods: string[] = [];
      try { assessmentMethods = JSON.parse(owned.assessment_methods || "[]") as string[]; } catch { return json({ error: "The submitted assessment methods could not be read." }, 409); }
      const methodRatings = Object.fromEntries(assessmentMethods.map((method) => [method, cleanText((rawMethodRatings as Record<string, unknown>)[method], 5)]));
      if (!assessmentMethods.length || Object.values(methodRatings).some((level) => !entrustmentLevels.has(level))) return json({ error: "Choose a valid rating for every assessment method." }, 400);
      const distinctLevels = [...new Set(Object.values(methodRatings))];
      const signed = await context.env.DB.prepare("SELECT ce_signed_at FROM epa_encounters WHERE id = ?1").bind(encounterId).first<{ ce_signed_at: string | null }>();
      if (signed?.ce_signed_at) return json({ error: "This encounter is already signed. Ask the student to resubmit if it needs to change." }, 409);
      const reviewResult = await context.env.DB.prepare(`
        UPDATE epa_reviews SET method_ratings = ?1, student_level = ?2, ce_level = NULL,
          ce_feedback = ?3, ce_author_id = ?4, ce_updated_at = CURRENT_TIMESTAMP
        WHERE encounter_id = ?5 AND epa_id = ?6
      `).bind(JSON.stringify(methodRatings), distinctLevels.length === 1 ? distinctLevels[0] : null, ceFeedback, session.user.id, encounterId, epaId).run();
      if (!reviewResult.meta.changes) return json({ error: "The selected EPA record was not found." }, 404);
      await context.env.DB.batch([
        context.env.DB.prepare("UPDATE epa_encounters SET status = 'reviewed', updated_at = CURRENT_TIMESTAMP WHERE id = ?1").bind(encounterId),
        context.env.DB.prepare("INSERT INTO workspace_audit_events (id, actor_id, placement_id, action, target_id) VALUES (?1, ?2, ?3, 'epa_reviewed', ?4)")
          .bind(crypto.randomUUID(), session.user.id, owned.placement_id, encounterId),
      ]);
      return json({ status: "reviewed" });
    }

    if (action === "sign") {
      if (profile.role !== "clinical-educator") return json({ error: "Only the linked clinical educator can sign an EPA encounter." }, 403);
      const encounterId = cleanText(body.encounterId, 80);
      const signatureData = typeof body.signatureData === "string" ? body.signatureData : "";
      if (!encounterId || signatureData.length > 250_000 || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(signatureData)) {
        return json({ error: "Draw a valid signature before approving this encounter." }, 400);
      }
      const owned = await context.env.DB.prepare(`
        SELECT encounter.placement_id
        FROM epa_encounters encounter
        JOIN placements placement ON placement.id = encounter.placement_id
        WHERE encounter.id = ?1 AND placement.educator_id = ?2 AND placement.status = 'active'
      `).bind(encounterId, session.user.id).first<{ placement_id: string }>();
      if (!owned) return json({ error: "This encounter is not in your active placement list." }, 403);
      const incomplete = await context.env.DB.prepare("SELECT COUNT(*) AS count FROM epa_reviews WHERE encounter_id = ?1 AND ce_updated_at IS NULL")
        .bind(encounterId).first<{ count: number }>();
      if (!incomplete || incomplete.count > 0) return json({ error: "Save the reviewed method ratings for every selected EPA before signing." }, 409);
      await context.env.DB.batch([
        context.env.DB.prepare("UPDATE epa_encounters SET status = 'reviewed', ce_signature_data = ?1, ce_signed_by = ?2, ce_signed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?3")
          .bind(signatureData, session.user.id, encounterId),
        context.env.DB.prepare("INSERT INTO workspace_audit_events (id, actor_id, placement_id, action, target_id) VALUES (?1, ?2, ?3, 'epa_signed', ?4)")
          .bind(crypto.randomUUID(), session.user.id, owned.placement_id, encounterId),
      ]);
      return json({ status: "approved" });
    }

    return json({ error: "Unsupported EPA action." }, 400);
  } catch (error) {
    console.error(JSON.stringify({ event: "epa_request_failed", message: error instanceof Error ? error.message : "Unknown error" }));
    return json({ error: "The EPA request could not be completed." }, 500);
  }
};
