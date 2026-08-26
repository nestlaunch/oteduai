export const LEARNING_PROGRESS_KEY = "ot-learning-module-progress-v1";

export function readCompletedLearningModules() {
  try {
    const stored = window.localStorage.getItem(LEARNING_PROGRESS_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function markLearningModuleComplete(slug: string) {
  const completed = new Set(readCompletedLearningModules());
  completed.add(slug);
  const next = [...completed];
  window.localStorage.setItem(LEARNING_PROGRESS_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("ot-learning-progress", { detail: next }));
  return next;
}
