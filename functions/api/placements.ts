import { requireSession } from "../_shared/auth";
import { cleanText, json, readJsonObject } from "../_shared/http";
import { getAppProfile, invitationCode, sha256Hex } from "../_shared/workspace";

type PlacementRow = {
  id: string;
  student_id: string;
  student_name: string;
  educator_id: string;
  educator_name: string;
  team: string;
  cpe_block: string;
  status: string;
  started_at: string;
  ended_at: string | null;
};

type InviteRow = {
  id: string;
  educator_id: string;
  educator_name: string;
  team: string;
  expires_at: string;
};

export const onRequest: PagesFunction<CloudflareEnv> = async (context) => {
  try {
    const session = await requireSession(context.env, context.request);
    if (!session) return json({ error: "Sign in to continue." }, 401);
    const profile = await getAppProfile(context.env.DB, session.user.id);
    if (!profile) return json({ error: "Complete your account profile first." }, 409);

    if (context.request.method === "GET") {
      const ownershipField = profile.role === "student" ? "p.student_id" : "p.educator_id";
      const result = await context.env.DB.prepare(`
        SELECT p.id, p.student_id, student.name AS student_name,
          p.educator_id, educator.name AS educator_name,
          p.team, p.cpe_block, p.status, p.started_at, p.ended_at
        FROM placements p
        JOIN "user" student ON student.id = p.student_id
        JOIN "user" educator ON educator.id = p.educator_id
        WHERE ${ownershipField} = ?1
        ORDER BY CASE p.status WHEN 'active' THEN 0 ELSE 1 END, p.updated_at DESC
      `).bind(session.user.id).all<PlacementRow>();
      return json({ placements: result.results });
    }

    if (context.request.method !== "POST") return json({ error: "Method not allowed." }, 405);
    const body = await readJsonObject(context.request);
    if (!body) return json({ error: "Invalid placement request." }, 400);
    const action = cleanText(body.action, 30);

    if (action === "create-invite") {
      if (profile.role !== "clinical-educator") return json({ error: "Only a clinical educator can create an invitation." }, 403);
      const code = invitationCode();
      const tokenHash = await sha256Hex(code);
      const inviteId = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
      await context.env.DB.batch([
        context.env.DB.prepare("INSERT INTO placement_invites (id, educator_id, token_hash, team, expires_at) VALUES (?1, ?2, ?3, ?4, ?5)")
          .bind(inviteId, session.user.id, tokenHash, profile.team, expiresAt),
        context.env.DB.prepare("INSERT INTO workspace_audit_events (id, actor_id, action, target_id) VALUES (?1, ?2, 'placement_invite_created', ?3)")
          .bind(crypto.randomUUID(), session.user.id, inviteId),
      ]);
      return json({ code, expiresAt }, 201);
    }

    if (action === "accept-invite") {
      if (profile.role !== "student" || !profile.cpe_block) return json({ error: "Only a student with a CPE block can accept an invitation." }, 403);
      const code = cleanText(body.code, 20).toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (code.length !== 8) return json({ error: "Enter the eight-character invitation code." }, 400);
      const tokenHash = await sha256Hex(code);
      const database = context.env.DB.withSession("first-primary");
      const invite = await database.prepare(`
        SELECT i.id, i.educator_id, educator.name AS educator_name, i.team, i.expires_at
        FROM placement_invites i
        JOIN "user" educator ON educator.id = i.educator_id
        WHERE i.token_hash = ?1 AND i.used_at IS NULL AND i.expires_at > ?2
      `).bind(tokenHash, new Date().toISOString()).first<InviteRow>();
      if (!invite) return json({ error: "That invitation is invalid, expired, or already used." }, 404);
      if (invite.team !== profile.team) return json({ error: "This invitation belongs to a different team." }, 409);

      const placementId = crypto.randomUUID();
      await database.batch([
        database.prepare(`
          INSERT INTO placements (id, invite_id, student_id, educator_id, team, cpe_block)
          VALUES (?1, ?2, ?3, ?4, ?5, ?6)
        `).bind(placementId, invite.id, session.user.id, invite.educator_id, invite.team, profile.cpe_block),
        database.prepare("UPDATE placement_invites SET used_at = CURRENT_TIMESTAMP WHERE id = ?1 AND used_at IS NULL").bind(invite.id),
        database.prepare("INSERT INTO workspace_audit_events (id, actor_id, placement_id, action, target_id) VALUES (?1, ?2, ?3, 'placement_invite_accepted', ?4)")
          .bind(crypto.randomUUID(), session.user.id, placementId, invite.id),
      ]);
      return json({ placement: {
        id: placementId,
        student_id: session.user.id,
        student_name: session.user.name,
        educator_id: invite.educator_id,
        educator_name: invite.educator_name,
        team: invite.team,
        cpe_block: profile.cpe_block,
        status: "active",
        started_at: new Date().toISOString(),
      } }, 201);
    }

    return json({ error: "Unsupported placement action." }, 400);
  } catch (error) {
    console.error(JSON.stringify({ event: "placement_request_failed", message: error instanceof Error ? error.message : "Unknown error" }));
    const message = error instanceof Error && /UNIQUE constraint failed/.test(error.message)
      ? "This student already has an active placement, or the invitation has already been used."
      : "The placement request could not be completed.";
    return json({ error: message }, 409);
  }
};
