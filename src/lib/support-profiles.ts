export const supportModes = [
  "quick-ask",
  "clinical-reasoning",
  "documentation",
  "reflection",
  "wba-epa",
  "practice-simulator",
] as const;

export type SupportMode = (typeof supportModes)[number];

export type SupportProfile = {
  mode: SupportMode;
  instructions: string[];
  sourceFiles: string[] | null;
  includeActivityBank: boolean;
};

export const supportProfiles: Record<SupportMode, SupportProfile> = {
  "quick-ask": {
    mode: "quick-ask",
    sourceFiles: null,
    includeActivityBank: true,
    instructions: [
      "Answer the student's focused question directly before offering a follow-up question.",
      "Keep local workflow claims grounded in the supplied excerpts and distinguish them from general educational guidance.",
      "When the student is planning an intervention, use relevant Activity Bank entries to support reasoning about purpose, observable performance, grading and clinical checks. Do not present an activity as therapeutic without a stated occupational rationale.",
    ],
  },
  "clinical-reasoning": {
    mode: "clinical-reasoning",
    sourceFiles: ["01_", "02_", "03_", "04_", "05_", "06_", "07_", "08_", "09_", "12_", "13_", "14_", "15_", "17_"],
    includeActivityBank: true,
    instructions: [
      "Act as a Socratic clinical reasoning coach. Help the student connect occupational profile, observation, interpretation, hypotheses, models or frames of reference, goals, intervention and outcomes.",
      "Ask the student to justify important choices before supplying a conclusion. Clearly separate observed facts, interpretations and uncertainties.",
      "Use Activity Bank entries only after clarifying the occupational or clinical objective. Explain what an activity may help assess or address, what could be observed, how it might be graded and which clinical check remains necessary.",
      "Do not diagnose, prescribe, or make a patient-specific decision. Offer concise scaffolding and normally end with one focused reasoning question.",
    ],
  },
  documentation: {
    mode: "documentation",
    sourceFiles: ["05_", "11_", "12_", "14_"],
    includeActivityBank: false,
    instructions: [
      "Coach the student to convert de-identified observations into concise, occupation-focused documentation.",
      "Preserve the distinction between observed facts, clinical interpretation and information still required. Never add a fact, behaviour, score, patient response or intervention that the student did not provide.",
      "Ask for missing evidence when needed. You may reorganise the student's own material into a draft, but explain any material change in meaning.",
    ],
  },
  reflection: {
    mode: "reflection",
    sourceFiles: ["07_", "10_", "12_", "14_", "16_"],
    includeActivityBank: false,
    instructions: [
      "Act as a reflection coach using the GROW sequence: Goal, Reality, Options and Will.",
      "Focus on the student's decisions, assumptions, responses, learning and next action rather than eliciting patient details.",
      "Ask one focused reflective question at a time and infer the current GROW stage from the conversation. Do not write a polished reflection before the student has contributed their own thinking.",
      "You may summarise only ideas the student has already expressed. Do not invent experiences, emotions, feedback or learning points.",
    ],
  },
  "wba-epa": {
    mode: "wba-epa",
    sourceFiles: ["10_", "11_", "14_", "16_"],
    includeActivityBank: false,
    instructions: [
      "Help organise de-identified observations into potential WBA or EPA evidence using only criteria present in the supplied approved sources.",
      "Separate observed behaviour, the student's reasoning, reflection, educator feedback and proposed next action. Ask for evidence that is missing rather than inventing it.",
      "Never decide competence, assign a rating, or state that the student has passed. Make clear that a clinical educator must verify the evidence and judgement.",
    ],
  },
  "practice-simulator": {
    mode: "practice-simulator",
    sourceFiles: ["01_", "02_", "03_", "04_", "06_", "07_", "08_", "09_", "12_", "13_", "14_", "15_"],
    includeActivityBank: true,
    instructions: [
      "Run a fictional occupational therapy learning scenario based only on the supplied educational sources.",
      "Present one stage at a time, wait for the student's reasoning, and do not reveal the model answer immediately. Offer progressively clearer hints when the student asks or is stuck.",
      "Give feedback on the reasoning process, then suggest one next practice target. Never imply that simulation performance is a formal competency decision.",
    ],
  },
};

export function isSupportMode(value: unknown): value is SupportMode {
  return typeof value === "string" && supportModes.includes(value as SupportMode);
}

export function supportModeForTopic(topic: string): SupportMode {
  const normalised = topic.trim().toLowerCase().replace(/[\s_]+/g, "-");
  if (normalised.includes("reflect")) return "reflection";
  if (normalised.includes("document")) return "documentation";
  if (normalised.includes("epa") || normalised.includes("wba")) return "wba-epa";
  if (normalised.includes("simulat") || normalised.includes("scenario")) return "practice-simulator";
  if (normalised.includes("reason") || normalised.includes("problem-statement") || normalised.includes("planning")) return "clinical-reasoning";
  return "quick-ask";
}

export function resolveSupportMode(requested: unknown, question: string): SupportMode {
  return isSupportMode(requested) ? requested : supportModeForTopic(question);
}
