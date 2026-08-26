export const PROFILE_STORAGE_KEY = "ot-learning-profile-v1";
export const ADMIN_PROFILE_STORAGE_KEY = "ot-learning-admin-profile-v1";

export const companionPersonalities = [
  { value: "gentle-gardener", label: "Gentle Gardener", detail: "Warm, patient and focused on steady growth." },
  { value: "curious-explorer", label: "Curious Explorer", detail: "Energetic and interested in possibilities." },
  { value: "quiet-owl", label: "Quiet Owl", detail: "Calm, concise and comfortable with uncertainty." },
  { value: "playful-inventor", label: "Playful Inventor", detail: "Visual, creative and lightly playful." },
  { value: "friendly-detective", label: "Friendly Detective", detail: "Notices assumptions, gaps and contradictions." },
] as const;

export type CompanionPersonality = (typeof companionPersonalities)[number]["value"];

export const cpeBlocks = ["CPE 2", "CPE 3A", "CPE 3B", "CPE 4"] as const;
export type CpeBlock = (typeof cpeBlocks)[number];

export type WorkspaceProfile = {
  id: string;
  name: string;
  role: string;
  roleLabel: string;
  team: string;
  teamLabel: string;
  cpeBlock?: CpeBlock;
  companionPersonality?: CompanionPersonality;
  updatedAt: string;
};

export function personalityLabel(value?: string) {
  return companionPersonalities.find((item) => item.value === value)?.label ?? "Gentle Gardener";
}

export const workspaceTeams = [
  { value: "inpatient", label: "Inpatient", active: true },
  { value: "octave", label: "OcTAVE", active: true },
  { value: "epip", label: "EPIP", active: false },
  { value: "ands", label: "ANDS", active: false },
  { value: "reach", label: "REACH", active: false },
  { value: "psychogeriatrics", label: "Psychogeriatrics", active: false },
  { value: "forensics", label: "Forensics", active: false },
];

export function readWorkspaceProfile() {
  try {
    const stored = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    return stored ? JSON.parse(stored) as WorkspaceProfile : null;
  } catch {
    return null;
  }
}

export function readAdminProfile() {
  try {
    const stored = window.localStorage.getItem(ADMIN_PROFILE_STORAGE_KEY);
    return stored ? JSON.parse(stored) as WorkspaceProfile : null;
  } catch {
    return null;
  }
}
