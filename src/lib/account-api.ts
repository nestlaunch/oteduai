export type AccountRole = "student" | "clinical-educator";

export type AccountProfile = {
  user: { id: string; name: string; email: string };
  profile: {
    user_id: string;
    role: AccountRole;
    team: string;
    cpe_block: string | null;
    companion_personality: string | null;
    onboarding_version: number;
    onboarding_completed_at: string | null;
  } | null;
};

export type Placement = {
  id: string;
  team: string;
  cpe_block: string;
  status: string;
  started_at: string;
  student_id: string;
  student_name: string;
  educator_id: string;
  educator_name: string;
};

export type ServerEpaRow = {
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
  ce_level: string | null;
  ce_feedback: string;
  ce_updated_at: string | null;
  assessment_methods: string;
  method_ratings: string;
  ce_signature_data: string | null;
  ce_signed_by: string | null;
  ce_signed_at: string | null;
};

export type ServerOrientationSubmission = {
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

function authScope(role: AccountRole) {
  return role === "clinical-educator" ? "educator" : "student";
}

async function request<T>(path: string, role: AccountRole, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", "X-Workspace-Role": role, ...init?.headers },
  });
  const body = await response.json().catch(() => ({})) as T & { error?: string; message?: string };
  if (!response.ok) throw new Error(body.error || body.message || "That request could not be completed.");
  return body;
}

export const accountApi = {
  signUp: (name: string, email: string, password: string, role: AccountRole = "student") => request(`/api/auth/${authScope(role)}/sign-up/email`, role, { method: "POST", body: JSON.stringify({ name, email, password }) }),
  signIn: (email: string, password: string, role: AccountRole = "student") => request(`/api/auth/${authScope(role)}/sign-in/email`, role, { method: "POST", body: JSON.stringify({ email, password }) }),
  signOut: (role: AccountRole = "student") => request(`/api/auth/${authScope(role)}/sign-out`, role, { method: "POST", body: "{}" }),
  registerRecoveryDevice: (deviceKey: string, role: AccountRole) => request<{ status: string }>("/api/account-recovery", role, { method: "POST", body: JSON.stringify({ action: "register", deviceKey }) }),
  resetWithRecoveryDevice: (payload: { email: string; role: AccountRole; newPassword: string; deviceKey: string; nextDeviceKey: string }) => request<{ status: string }>("/api/account-recovery", payload.role, { method: "POST", body: JSON.stringify({ action: "reset", ...payload }) }),
  profile: (role: AccountRole = "student") => request<AccountProfile>("/api/workspace/profile", role),
  saveProfile: (profile: Record<string, string>) => request<AccountProfile>("/api/workspace/profile", profile.role === "clinical-educator" ? "clinical-educator" : "student", { method: "POST", body: JSON.stringify(profile) }),
  onboardingStatus: () => request<{ completed: boolean; completedAt: string | null; requiredVersion: number }>("/api/onboarding", "student"),
  completeOnboarding: () => request<{ completed: boolean; requiredVersion: number }>("/api/onboarding", "student", { method: "POST", body: "{}" }),
  resetOnboarding: () => request<{ completed: boolean; requiredVersion: number }>("/api/onboarding", "student", { method: "DELETE" }),
  placements: (role: AccountRole = "student") => request<{ placements: Placement[] }>("/api/placements", role),
  createInvite: () => request<{ code: string; expiresAt: string }>("/api/placements", "clinical-educator", { method: "POST", body: JSON.stringify({ action: "create-invite" }) }),
  acceptInvite: (code: string) => request<{ placement: Placement }>("/api/placements", "student", { method: "POST", body: JSON.stringify({ action: "accept-invite", code }) }),
  epa: (role: AccountRole = "student") => request<{ encounters: ServerEpaRow[] }>("/api/epa", role),
  submitEpa: (payload: Record<string, unknown>) => request<{ encounterId: string; status: string }>("/api/epa", "student", { method: "POST", body: JSON.stringify({ action: "submit", ...payload }) }),
  deleteEpa: (clientRecordId: string) => request<{ status: string }>("/api/epa", "student", { method: "POST", body: JSON.stringify({ action: "delete", clientRecordId }) }),
  reviewEpa: (payload: Record<string, unknown>) => request<{ status: string }>("/api/epa", "clinical-educator", { method: "POST", body: JSON.stringify({ action: "review", ...payload }) }),
  signEpa: (payload: { encounterId: string; signatureData: string }) => request<{ status: string }>("/api/epa", "clinical-educator", { method: "POST", body: JSON.stringify({ action: "sign", ...payload }) }),
  orientationSubmissions: (role: AccountRole = "student") => request<{ submissions: ServerOrientationSubmission[] }>("/api/orientation-submissions", role),
  shareOrientation: (payload: Record<string, unknown>) => request<{ submissionId: string; status: string }>("/api/orientation-submissions", "student", { method: "POST", body: JSON.stringify(payload) }),
};
