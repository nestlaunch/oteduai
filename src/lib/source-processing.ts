export const SOURCE_PROCESSING_VERSION = "source-context-v1";

export const sourceFolderKinds = [
  "article",
  "reflection",
  "session-plan",
  "session-review",
  "supervision",
  "learning-question",
] as const;

export type SourceFolderKind = (typeof sourceFolderKinds)[number];

export type SourceProfile = {
  version: string;
  summary: string;
  keyIdeas: string[];
  limitations: string[];
  suggestedNodeIds: string[];
};

export const sourceProcessingPolicies: Record<SourceFolderKind, {
  label: string;
  purpose: string;
  extractionFocus: string[];
}> = {
  article: {
    label: "Article or professional resource",
    purpose: "Separate the source question, claims, evidence, limitations and possible relevance to occupational therapy reasoning.",
    extractionFocus: ["question or purpose", "main claims", "population or context", "methods or evidence", "limitations", "possible practice relevance"],
  },
  reflection: {
    label: "Reflection source",
    purpose: "Preserve the writer's account while separating description, interpretation, emotion and learning.",
    extractionFocus: ["experience described", "observations", "interpretation", "emotional response", "learning or unresolved uncertainty"],
  },
  "session-plan": {
    label: "Session plan",
    purpose: "Identify the intended outcome, rationale, activity demands, grading, predicted response and uncertainties.",
    extractionFocus: ["intended outcome", "rationale", "activity demands", "grading and cues", "predicted response", "contingency or uncertainty"],
  },
  "session-review": {
    label: "Session review",
    purpose: "Compare the planned outcome with observations, supports used, changes in performance and questions for review.",
    extractionFocus: ["planned outcome", "observed performance", "support or grading used", "difference from prediction", "possible explanation", "next review question"],
  },
  supervision: {
    label: "Supervision material",
    purpose: "Keep the student's prior view, educator feedback, revised understanding and proposed application distinct.",
    extractionFocus: ["student's original view", "supervision question", "educator feedback", "revised understanding", "planned application", "review criterion"],
  },
  "learning-question": {
    label: "Learning question or reference",
    purpose: "Identify the question, current account, relevant information, uncertainty and what evidence could change the account.",
    extractionFocus: ["learning question", "current account", "relevant information", "uncertainty", "evidence needed", "possible connections"],
  },
};

const nodeKeywords: Record<string, string[]> = {
  observation: ["observe", "observation", "performance", "assessment", "cue", "prompt", "task behaviour"],
  "occupational-profile": ["occupational profile", "role", "routine", "interest", "priority", "meaningful", "participation"],
  formulation: ["formulation", "hypothesis", "contributing factor", "person environment occupation", "moho", "peop"],
  "therapeutic-use": ["therapeutic use", "rapport", "relationship", "communication style", "engagement", "self-awareness"],
  "session-planning": ["session plan", "objective", "intended outcome", "session structure", "contingency"],
  "activity-grading": ["grade", "grading", "adapt", "simplify", "challenge", "task demand", "scaffold"],
  documentation: ["document", "documentation", "clinical communication", "handover", "report", "record"],
  "scientific-reasoning": ["research", "evidence", "study", "method", "result", "limitation", "article"],
  "reflective-practice": ["reflection", "reflect", "learned", "realised", "interpretation", "next time"],
  supervision: ["supervision", "supervisor", "clinical educator", "feedback", "educator"],
};

function cleanSentence(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function candidateSentences(text: string) {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map(cleanSentence)
    .filter((sentence) => sentence.length >= 45 && sentence.length <= 420);
}

export function suggestedSourceNodeIds(text: string, limit = 4) {
  const searchable = text.toLowerCase();
  return Object.entries(nodeKeywords)
    .map(([nodeId, keywords]) => ({
      nodeId,
      score: keywords.reduce((total, keyword) => total + (searchable.includes(keyword) ? 1 : 0), 0),
    }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit)
    .map((item) => item.nodeId);
}

export function buildLocalSourceProfile(kind: SourceFolderKind, title: string, notes: string, text: string): SourceProfile {
  const policy = sourceProcessingPolicies[kind];
  const sentences = candidateSentences(text);
  const keyIdeas = sentences.slice(0, 4);
  const summaryParts = [notes.trim(), ...sentences].filter(Boolean).slice(0, 2);
  const searchable = `${title}\n${notes}\n${text}`;
  return {
    version: SOURCE_PROCESSING_VERSION,
    summary: cleanSentence(summaryParts.join(" ")).slice(0, 700) || `${policy.label} uploaded for private companion context.`,
    keyIdeas,
    limitations: ["This local fallback profile has not been interpreted by the configured AI; inspect the original source before relying on it."],
    suggestedNodeIds: suggestedSourceNodeIds(searchable),
  };
}

export function isSourceFolderKind(value: unknown): value is SourceFolderKind {
  return typeof value === "string" && sourceFolderKinds.includes(value as SourceFolderKind);
}
