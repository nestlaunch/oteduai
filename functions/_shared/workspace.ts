export type AppRole = "student" | "clinical-educator";

export type AppProfileRow = {
  user_id: string;
  role: AppRole;
  team: string;
  cpe_block: string | null;
  companion_personality: string | null;
  onboarding_version: number;
  onboarding_completed_at: string | null;
};

export const activeTeams = new Set(["inpatient", "octave"]);
export const cpeBlocks = new Set(["CPE 2", "CPE 3A", "CPE 3B", "CPE 4"]);
export const epaIds = new Set([
  "occupational-assessment",
  "therapy-planning",
  "therapy-implementation",
  "transition-of-care",
  "patient-education",
]);
export const entrustmentLevels = new Set(["", "L1", "L2a", "L2b", "L3a", "L3b"]);

export async function getAppProfile(db: D1Database, userId: string) {
  return db.prepare("SELECT user_id, role, team, cpe_block, companion_personality, onboarding_version, onboarding_completed_at FROM app_profiles WHERE user_id = ?1")
    .bind(userId)
    .first<AppProfileRow>();
}

export async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function invitationCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}
