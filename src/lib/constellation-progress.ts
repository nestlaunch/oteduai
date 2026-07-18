export const CONSTELLATION_PROGRESS_KEY = "ot-constellation-module-progress-v1";
export const CONSTELLATION_PROGRESS_EVENT = "ot-constellation-progress";

export function readCompletedConstellationModules() {
  try {
    const stored = window.localStorage.getItem(CONSTELLATION_PROGRESS_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function markConstellationModuleComplete(id: string) {
  const completed = new Set(readCompletedConstellationModules());
  completed.add(id);
  const next = [...completed];
  window.localStorage.setItem(CONSTELLATION_PROGRESS_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(CONSTELLATION_PROGRESS_EVENT, { detail: next }));
  return next;
}

export function resetConstellationModuleProgress() {
  window.localStorage.removeItem(CONSTELLATION_PROGRESS_KEY);
  window.dispatchEvent(new CustomEvent(CONSTELLATION_PROGRESS_EVENT, { detail: [] }));
}
