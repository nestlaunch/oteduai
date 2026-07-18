export const PROFILE_STORAGE_KEY = "ot-learning-profile-v1";
export const ADMIN_PROFILE_STORAGE_KEY = "ot-learning-admin-profile-v1";

export type WorkspaceProfile = {
  id: string;
  name: string;
  role: string;
  roleLabel: string;
  team: string;
  teamLabel: string;
  updatedAt: string;
};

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
