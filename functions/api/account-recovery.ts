import { createWorkspaceAuth, requireSession, type AuthScope } from "../_shared/auth";
import { cleanText, json, readJsonObject } from "../_shared/http";
import { getAppProfile, sha256Hex } from "../_shared/workspace";

const keyPattern = /^[a-f0-9]{64}$/;

export const onRequest: PagesFunction<CloudflareEnv> = async (context) => {
  try {
    if (context.request.method !== "POST") return json({ error: "Method not allowed." }, 405);
    const body = await readJsonObject(context.request, 8_000);
    if (!body) return json({ error: "Invalid recovery request." }, 400);
    const action = cleanText(body.action, 20);

    if (action === "register") {
      const session = await requireSession(context.env, context.request);
      if (!session) return json({ error: "Sign in to register this device." }, 401);
      const profile = await getAppProfile(context.env.DB, session.user.id);
      const deviceKey = cleanText(body.deviceKey, 64).toLowerCase();
      if (!profile || !keyPattern.test(deviceKey)) return json({ error: "A valid device recovery key is required." }, 400);
      await context.env.DB.prepare(`
        INSERT INTO account_recovery_keys (user_id, key_hash) VALUES (?1, ?2)
        ON CONFLICT(user_id) DO UPDATE SET key_hash = excluded.key_hash, updated_at = CURRENT_TIMESTAMP
      `).bind(session.user.id, await sha256Hex(deviceKey)).run();
      return json({ status: "registered" });
    }

    if (action === "reset") {
      const email = cleanText(body.email, 254).toLowerCase();
      const role = cleanText(body.role, 30);
      const deviceKey = cleanText(body.deviceKey, 64).toLowerCase();
      const nextDeviceKey = cleanText(body.nextDeviceKey, 64).toLowerCase();
      const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
      if (!email || !["student", "clinical-educator"].includes(role) || !keyPattern.test(deviceKey) || !keyPattern.test(nextDeviceKey) || newPassword.length < 10 || newPassword.length > 128) {
        return json({ error: "Complete all password recovery fields." }, 400);
      }
      const keyHash = await sha256Hex(deviceKey);
      const account = await context.env.DB.prepare(`
        SELECT user.id, user.email
        FROM "user" user
        JOIN app_profiles profile ON profile.user_id = user.id
        JOIN account_recovery_keys recovery ON recovery.user_id = user.id
        WHERE lower(user.email) = ?1 AND profile.role = ?2 AND recovery.key_hash = ?3
      `).bind(email, role, keyHash).first<{ id: string; email: string }>();
      if (!account) return json({ error: "This browser is not registered for that account. Contact the pilot administrator for recovery." }, 403);

      const scope: AuthScope = role === "clinical-educator" ? "educator" : "student";
      let resetToken = "";
      const auth = createWorkspaceAuth(context.env, context.request, scope, async ({ user, token }) => {
        if (user.id === account.id) resetToken = token;
      });
      await auth.api.requestPasswordReset({ body: { email: account.email } });
      if (!resetToken) return json({ error: "The account recovery request could not be completed." }, 409);
      await auth.api.resetPassword({ body: { newPassword, token: resetToken } });
      await context.env.DB.batch([
        context.env.DB.prepare("UPDATE account_recovery_keys SET key_hash = ?1, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?2")
          .bind(await sha256Hex(nextDeviceKey), account.id),
        context.env.DB.prepare("INSERT INTO workspace_audit_events (id, actor_id, action, target_id) VALUES (?1, ?2, 'account_recovered', ?3)")
          .bind(crypto.randomUUID(), account.id, account.id),
      ]);
      return json({ status: "reset" });
    }

    return json({ error: "Unsupported recovery action." }, 400);
  } catch (error) {
    console.error(JSON.stringify({ event: "account_recovery_failed", message: error instanceof Error ? error.message : "Unknown error" }));
    return json({ error: "Account recovery is temporarily unavailable." }, 500);
  }
};
