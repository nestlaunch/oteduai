import type { SourceProfile } from "@/lib/source-processing";

export const STUDENT_RECORDS_STORAGE_KEY = "ot-learning-student-records-v1";
export const CONVERSATIONS_STORAGE_KEY = "ot-learning-conversations-v1";
export const ACTIVE_CONVERSATION_STORAGE_KEY = "ot-learning-active-conversation-v1";
const STUDENT_FILE_DATABASE = "ot-learning-local-files-v1";
const STUDENT_FILE_DATABASE_VERSION = 2;
const STUDENT_FILE_STORE = "files";
const STUDENT_SOURCE_TEXT_STORE = "source-text";

export const studentFolderKinds = [
  "reflection",
  "session-plan",
  "session-review",
  "supervision",
  "learning-question",
  "article",
] as const;

export type StudentFolderKind = (typeof studentFolderKinds)[number];
export type KnowledgeState = "expressed" | "reflected" | "connected" | "applied" | "revisited" | "supervisor-confirmed";

export type StudentRecord = {
  id: string;
  kind: StudentFolderKind;
  title: string;
  body: string;
  state: KnowledgeState;
  createdAt: string;
  updatedAt: string;
  supervisorIntroduced?: boolean;
  sourceConversationId?: string;
  externalUrl?: string;
  fileName?: string;
  mimeType?: string;
  /** Legacy records may contain extracted text in localStorage. New uploads keep it in IndexedDB. */
  extractedText?: string;
  sourceProfile?: SourceProfile;
  sourceIds?: string[];
  nodeIds?: string[];
  /** Exact nodes in the current Mindmap. Legacy records continue to use nodeIds. */
  mapNodeIds?: string[];
};

export type ConversationMessage = {
  id: string;
  role: "student" | "companion";
  text: string;
  createdAt: string;
  inferredContext?: "case" | "planning" | "reflection" | "supervision" | "article" | "general";
  learningFunction?: "opening" | "express" | "inspect" | "connect" | "challenge" | "apply";
};

export type Conversation = {
  id: string;
  title: string;
  messages: ConversationMessage[];
  createdAt: string;
  updatedAt: string;
};

export const constellationNodes = [
  { id: "observation", title: "Assessment through observation", category: "Reasoning" },
  { id: "occupational-profile", title: "Occupational profile", category: "Reasoning" },
  { id: "formulation", title: "Occupational formulation", category: "Reasoning" },
  { id: "therapeutic-use", title: "Therapeutic use of self", category: "Practice" },
  { id: "session-planning", title: "Session planning", category: "Practice" },
  { id: "activity-grading", title: "Activity grading", category: "Practice" },
  { id: "documentation", title: "Clinical communication", category: "Practice" },
  { id: "scientific-reasoning", title: "Scientific reasoning", category: "Evidence" },
  { id: "reflective-practice", title: "Reflective practice", category: "Development" },
  { id: "supervision", title: "Use of supervision", category: "Development" },
] as const;

export const mindmapConnections = [
  ["observation", "occupational-profile"],
  ["observation", "formulation"],
  ["occupational-profile", "formulation"],
  ["formulation", "session-planning"],
  ["formulation", "scientific-reasoning"],
  ["therapeutic-use", "observation"],
  ["therapeutic-use", "session-planning"],
  ["session-planning", "activity-grading"],
  ["session-planning", "documentation"],
  ["activity-grading", "observation"],
  ["documentation", "supervision"],
  ["scientific-reasoning", "formulation"],
  ["reflective-practice", "therapeutic-use"],
  ["reflective-practice", "supervision"],
  ["supervision", "session-planning"],
] as const;

export const folderDefinitions: Array<{
  kind: StudentFolderKind;
  title: string;
  shortTitle: string;
  description: string;
  prompt: string;
}> = [
  { kind: "reflection", title: "Reflections", shortTitle: "Reflections", description: "Your interpretation of experiences and how your thinking changes.", prompt: "What happened, what did you notice, and what do you currently think it means?" },
  { kind: "session-plan", title: "Session plans", shortTitle: "Plans", description: "Capture your reasoning before knowing the outcome.", prompt: "What is your intended outcome, rationale, plan and uncertainty?" },
  { kind: "session-review", title: "Session reviews", shortTitle: "Reviews", description: "Compare what you expected with what you observed.", prompt: "What differed from your prediction, and what might explain it?" },
  { kind: "supervision", title: "Supervision", shortTitle: "Supervision", description: "Prepare questions and process feedback introduced by your supervisor.", prompt: "What have you already considered, and what exactly do you need help understanding?" },
  { kind: "learning-question", title: "Learning questions", shortTitle: "Questions", description: "Keep uncertainty visible instead of rushing to an answer.", prompt: "What is the edge of your current understanding?" },
  { kind: "article", title: "Articles and scientific reasoning", shortTitle: "Articles", description: "Record what you understood and whether it applies—not merely what you uploaded.", prompt: "What question does this article address, and what is your interpretation?" },
];

export function readStudentRecords(): StudentRecord[] {
  try {
    const stored = window.localStorage.getItem(STUDENT_RECORDS_STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed as StudentRecord[] : [];
  } catch {
    return [];
  }
}

export function writeStudentRecords(records: StudentRecord[]) {
  window.localStorage.setItem(STUDENT_RECORDS_STORAGE_KEY, JSON.stringify(records));
  window.dispatchEvent(new CustomEvent("student-workspace-updated", { detail: records }));
}

export function processedStudentMemory(records: StudentRecord[]) {
  return records
    .filter((record) => record.state !== "expressed")
    .slice(-12)
    .map((record) => ({ title: record.title, text: record.body.slice(0, 900), state: record.state, nodeIds: record.nodeIds ?? [] }));
}

function knowledgeTerms(value: string) {
  return [...new Set(value.toLowerCase().match(/[a-z0-9]{3,}/g) ?? [])].slice(0, 24);
}

function bestDocumentExcerpt(text: string, terms: string[]) {
  const chunks = Array.from({ length: Math.ceil(text.length / 1_600) }, (_, index) => text.slice(index * 1_500, index * 1_500 + 1_600));
  return chunks.sort((left, right) => {
    const score = (chunk: string) => terms.reduce((total, term) => total + (chunk.toLowerCase().includes(term) ? 1 : 0), 0);
    return score(right) - score(left);
  })[0] ?? "";
}

export async function personalKnowledgeContext(records: StudentRecord[], question: string) {
  const terms = knowledgeTerms(question);
  const documents = records.filter((record) => record.fileName && (record.extractedText || record.body || record.sourceProfile));
  const withText = await Promise.all(documents.map(async (record) => ({
    record,
    extractedText: record.extractedText ?? await readLocalSourceText(record.id) ?? "",
  })));
  return withText
    .map(({ record, extractedText }) => {
      const profile = record.sourceProfile;
      const profileText = [profile?.summary, ...(profile?.keyIdeas ?? [])].filter(Boolean).join(" ");
      const searchable = `${record.title} ${record.body} ${record.fileName} ${profileText} ${extractedText}`.toLowerCase();
      const score = terms.reduce((total, term) => total + (searchable.includes(term) ? 1 : 0), 0);
      const excerpt = bestDocumentExcerpt(extractedText, terms);
      return {
        id: record.id,
        title: record.title,
        kind: record.kind,
        state: "uploaded",
        body: [
          record.body ? `Student note: ${record.body}` : "",
          profile?.summary ? `Source profile: ${profile.summary}` : "",
          profile?.keyIdeas.length ? `Extracted ideas: ${profile.keyIdeas.join(" | ")}` : "",
          profile?.limitations.length ? `Source cautions: ${profile.limitations.join(" | ")}` : "",
          excerpt ? `Relevant document excerpt: ${excerpt}` : "",
        ].filter(Boolean).join("\n"),
        fileName: record.fileName,
        sourceNodeIds: profile?.suggestedNodeIds ?? [],
        score,
        updatedAt: record.updatedAt,
      };
    })
    .sort((left, right) => right.score - left.score || right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, 6)
    .map((item) => ({ id: item.id, title: item.title, kind: item.kind, state: item.state, body: item.body, fileName: item.fileName, sourceNodeIds: item.sourceNodeIds }));
}

export function readConversations(): Conversation[] {
  try {
    const stored = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    return stored ? JSON.parse(stored) as Conversation[] : [];
  } catch { return []; }
}

export function writeConversations(conversations: Conversation[]) {
  window.localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations));
}

export function createConversation(): Conversation {
  const now = new Date().toISOString();
  return { id: crypto.randomUUID(), title: "New conversation", messages: [], createdAt: now, updatedAt: now };
}

export function constellationEvidence(records: StudentRecord[]) {
  return constellationNodes.map((node) => {
    const evidence = records.filter((record) => record.nodeIds?.includes(node.id));
    const states = new Set(evidence.map((record) => record.state));
    const status: KnowledgeState | "quiet" = states.has("supervisor-confirmed") ? "supervisor-confirmed"
      : states.has("revisited") ? "revisited"
        : states.has("applied") ? "applied"
          : states.has("connected") ? "connected"
            : states.has("reflected") || states.has("expressed") ? "reflected" : "quiet";
    return { ...node, status, evidence };
  });
}

function openFileDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(STUDENT_FILE_DATABASE, STUDENT_FILE_DATABASE_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STUDENT_FILE_STORE)) request.result.createObjectStore(STUDENT_FILE_STORE);
      if (!request.result.objectStoreNames.contains(STUDENT_SOURCE_TEXT_STORE)) request.result.createObjectStore(STUDENT_SOURCE_TEXT_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveLocalFile(id: string, file: File) {
  const database = await openFileDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STUDENT_FILE_STORE, "readwrite");
    transaction.objectStore(STUDENT_FILE_STORE).put(file, id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
}

export async function saveLocalSource(id: string, file: File, extractedText: string) {
  const database = await openFileDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction([STUDENT_FILE_STORE, STUDENT_SOURCE_TEXT_STORE], "readwrite");
    transaction.objectStore(STUDENT_FILE_STORE).put(file, id);
    transaction.objectStore(STUDENT_SOURCE_TEXT_STORE).put(extractedText, id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
}

export async function readLocalFile(id: string): Promise<Blob | null> {
  const database = await openFileDatabase();
  const file = await new Promise<Blob | null>((resolve, reject) => {
    const request = database.transaction(STUDENT_FILE_STORE, "readonly").objectStore(STUDENT_FILE_STORE).get(id);
    request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : null);
    request.onerror = () => reject(request.error);
  });
  database.close();
  return file;
}

export async function readLocalSourceText(id: string): Promise<string | null> {
  const database = await openFileDatabase();
  const text = await new Promise<string | null>((resolve, reject) => {
    const request = database.transaction(STUDENT_SOURCE_TEXT_STORE, "readonly").objectStore(STUDENT_SOURCE_TEXT_STORE).get(id);
    request.onsuccess = () => resolve(typeof request.result === "string" ? request.result : null);
    request.onerror = () => reject(request.error);
  });
  database.close();
  return text;
}

export async function deleteLocalFile(id: string) {
  const database = await openFileDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction([STUDENT_FILE_STORE, STUDENT_SOURCE_TEXT_STORE], "readwrite");
    transaction.objectStore(STUDENT_FILE_STORE).delete(id);
    transaction.objectStore(STUDENT_SOURCE_TEXT_STORE).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
}
