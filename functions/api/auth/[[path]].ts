import { createWorkspaceAuth, type AuthScope } from "../../_shared/auth";
import { json } from "../../_shared/http";

export const onRequest: PagesFunction<CloudflareEnv> = async (context) => {
  if (!context.env.DB || !context.env.BETTER_AUTH_SECRET) {
    return json({ error: "Account service is not configured." }, 503);
  }
  try {
    const scope = new URL(context.request.url).pathname.split("/")[3] as AuthScope | undefined;
    if (scope !== "student" && scope !== "educator") return json({ error: "Choose a student or educator sign-in." }, 404);
    return await createWorkspaceAuth(context.env, context.request, scope).handler(context.request);
  } catch (error) {
    console.error(JSON.stringify({ event: "auth_request_failed", message: error instanceof Error ? error.message : "Unknown error" }));
    return json({ error: "Account service is unavailable." }, 500);
  }
};
