import { requireSession } from "../_shared/auth";
import { json } from "../_shared/http";
import { getAppProfile } from "../_shared/workspace";

const ONBOARDING_VERSION = 1;

export const onRequest: PagesFunction<CloudflareEnv> = async (context) => {
  try {
    const session = await requireSession(context.env, context.request);
    if (!session) return json({ error: "Sign in to continue." }, 401);
    const profile = await getAppProfile(context.env.DB, session.user.id);
    if (!profile) return json({ error: "Complete your account profile first." }, 409);

    if (context.request.method === "GET") {
      return json({
        requiredVersion: ONBOARDING_VERSION,
        completed: profile.team !== "octave" || profile.onboarding_version >= ONBOARDING_VERSION,
        completedAt: profile.onboarding_completed_at,
      });
    }

    if (profile.role !== "student" || profile.team !== "octave") return json({ error: "This orientation is for OcTAVE students." }, 403);

    if (context.request.method === "DELETE") {
      await context.env.DB.prepare(`
        UPDATE app_profiles
        SET onboarding_version = 0, onboarding_completed_at = NULL, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?1
      `).bind(session.user.id).run();
      return json({ completed: false, requiredVersion: ONBOARDING_VERSION });
    }

    if (context.request.method !== "POST") return json({ error: "Method not allowed." }, 405);

    await context.env.DB.prepare(`
      UPDATE app_profiles
      SET onboarding_version = ?1, onboarding_completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?2
    `).bind(ONBOARDING_VERSION, session.user.id).run();
    return json({ completed: true, requiredVersion: ONBOARDING_VERSION });
  } catch (error) {
    console.error(JSON.stringify({ event: "onboarding_progress_failed", message: error instanceof Error ? error.message : "Unknown error" }));
    return json({ error: "The orientation status could not be updated." }, 500);
  }
};
