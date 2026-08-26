import { betterAuth } from "better-auth";

export type AuthScope = "student" | "educator";
type PasswordResetHandler = (data: { user: { id: string; email: string; name: string }; token: string }) => Promise<void>;

export function authScopeFromRequest(request: Request): AuthScope {
  return request.headers.get("X-Workspace-Role") === "clinical-educator" ? "educator" : "student";
}

export function createWorkspaceAuth(env: CloudflareEnv, request: Request, scope: AuthScope, passwordResetHandler?: PasswordResetHandler) {
  const origin = new URL(request.url).origin;
  return betterAuth({
    database: env.DB,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: origin,
    basePath: `/api/auth/${scope}`,
    trustedOrigins: [origin],
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: passwordResetHandler ? async ({ user, token }) => passwordResetHandler({ user, token }) : undefined,
    },
    advanced: {
      database: { generateId: () => crypto.randomUUID() },
      cookiePrefix: `ot-learning-${scope}`,
    },
    rateLimit: { enabled: true, window: 60, max: 30 },
  });
}

export async function requireSession(env: CloudflareEnv, request: Request) {
  return createWorkspaceAuth(env, request, authScopeFromRequest(request)).api.getSession({ headers: request.headers });
}
