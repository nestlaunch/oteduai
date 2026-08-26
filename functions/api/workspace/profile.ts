import { requireSession } from "../../_shared/auth";
import { cleanText, json, readJsonObject } from "../../_shared/http";
import { activeTeams, cpeBlocks, getAppProfile, type AppRole } from "../../_shared/workspace";

export const onRequest: PagesFunction<CloudflareEnv> = async (context) => {
  try {
    const session = await requireSession(context.env, context.request);
    if (!session) return json({ error: "Sign in to continue." }, 401);

    if (context.request.method === "GET") {
      const profile = await getAppProfile(context.env.DB, session.user.id);
      return json({ user: { id: session.user.id, name: session.user.name, email: session.user.email }, profile });
    }

    if (context.request.method !== "POST") return json({ error: "Method not allowed." }, 405);
    const body = await readJsonObject(context.request);
    if (!body) return json({ error: "Invalid profile request." }, 400);

    const role = cleanText(body.role, 30) as AppRole;
    const team = cleanText(body.team, 40);
    const cpeBlock = cleanText(body.cpeBlock, 20);
    const personality = cleanText(body.companionPersonality, 50);
    if ((role !== "student" && role !== "clinical-educator") || !activeTeams.has(team)) {
      return json({ error: "Choose a valid role and active team." }, 400);
    }
    if (role === "student" && !cpeBlocks.has(cpeBlock)) {
      return json({ error: "Choose a valid CPE block." }, 400);
    }

    const existing = await getAppProfile(context.env.DB, session.user.id);
    if (existing && existing.role !== role) {
      return json({ error: "An account role cannot be changed after registration." }, 409);
    }

    await context.env.DB.prepare(`
      INSERT INTO app_profiles (user_id, role, team, cpe_block, companion_personality)
      VALUES (?1, ?2, ?3, ?4, ?5)
      ON CONFLICT(user_id) DO UPDATE SET
        team = excluded.team,
        cpe_block = excluded.cpe_block,
        companion_personality = excluded.companion_personality,
        updated_at = CURRENT_TIMESTAMP
    `).bind(session.user.id, role, team, role === "student" ? cpeBlock : null, personality || null).run();

    const profile = await getAppProfile(context.env.DB, session.user.id);
    return json({ user: { id: session.user.id, name: session.user.name, email: session.user.email }, profile });
  } catch (error) {
    console.error(JSON.stringify({ event: "workspace_profile_failed", message: error instanceof Error ? error.message : "Unknown error" }));
    return json({ error: "The account profile could not be updated." }, 500);
  }
};
