"use client";

import {
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  Circle,
  ClipboardList,
  LocateFixed,
  Map,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { singaporeVocationalEvidenceCards } from "@/lib/evidence-feed";
import { readStudentRecords, type KnowledgeState, type StudentRecord } from "@/lib/student-workspace";

type LearningNode = {
  id: string;
  kind: "root" | "category" | "topic";
  branch: "orientation" | "process" | "models" | "resources";
  title: string;
  shortTitle: string;
  mapLabel?: [string, string];
  summary: string;
  prompt: string;
  source: string;
  href?: string;
  cta?: string;
  x: number;
  y: number;
  radius: number;
  requires: string[];
  requiresAny?: string[];
  next: string[];
};

const learningNodes: LearningNode[] = [
  {
    id: "welcome",
    kind: "root",
    branch: "orientation",
    title: "Welcome to IMH",
    shortTitle: "Welcome to IMH",
    summary: "Use this map to connect the OT process, MOHO formulation and IMH resources without losing sight of occupation, context and the person's point of view.",
    prompt: "Which branch would help you make sense of your current learning or clinical question?",
    source: "Orientation hub",
    x: 600,
    y: 66,
    radius: 36,
    requires: [],
    next: ["ot-process", "models", "imh-resources"],
  },
  {
    id: "ot-process",
    kind: "category",
    branch: "process",
    title: "OT Process",
    shortTitle: "OT Process",
    summary: "Move from the occupational question and initial assessment to functional evidence, formulation, intervention, review and transition planning.",
    prompt: "Where are you in the OT process, and what evidence is needed before moving to the next step?",
    source: "KB 14 — OT Process and Clinical Reasoning Workflow",
    x: 215,
    y: 165,
    radius: 31,
    requires: ["welcome"],
    next: ["initial-assessment", "functional-assessments", "standardised-assessments", "formulation-goals", "interventions", "re-evaluation"],
  },
  {
    id: "initial-assessment",
    kind: "topic",
    branch: "process",
    title: "Initial assessment",
    shortTitle: "Initial assessment",
    mapLabel: ["Initial", "assessment"],
    summary: "Clarify the referral and occupational question, gather the occupational profile, observe current routines and identify the person's goals and context.",
    prompt: "What does the person need or want to do, and what is currently getting in the way?",
    source: "KB 03 / KB 14 — first contact and occupational profile",
    x: 70,
    y: 285,
    radius: 23,
    requires: ["ot-process"],
    next: ["functional-assessments", "standardised-assessments", "formulation-goals"],
  },
  {
    id: "functional-assessments",
    kind: "topic",
    branch: "process",
    title: "Functional assessments",
    shortTitle: "Functional assessments",
    mapLabel: ["Functional", "assessments"],
    summary: "Use meaningful activity to observe participation, occupational performance, motor, process and social interaction skills, and the support that changes performance.",
    prompt: "What did the person do, what assistance was required, and did performance change across task or context?",
    source: "KB 03 — cognitive and functional assessment",
    x: 180,
    y: 305,
    radius: 23,
    requires: ["ot-process"],
    next: ["standardised-assessments", "formulation-goals", "dimensions-doing"],
  },
  {
    id: "standardised-assessments",
    kind: "topic",
    branch: "process",
    title: "Standardised assessments",
    shortTitle: "Standardised assessments",
    mapLabel: ["Standardised", "assessments"],
    summary: "Use tools such as ACLS, BACS or MoCA when indicated. Treat scores as hypotheses about cognition or learning needs, then test their meaning in occupation.",
    prompt: "Why is this tool indicated, and what functional observation is needed to interpret its result?",
    source: "KB 03 — ACLS, BACS and MoCA",
    x: 300,
    y: 285,
    radius: 23,
    requires: ["ot-process"],
    next: ["functional-assessments", "formulation-goals", "performance-capacity"],
  },
  {
    id: "formulation-goals",
    kind: "topic",
    branch: "process",
    title: "Formulation and goals",
    shortTitle: "Formulation and goals",
    mapLabel: ["Formulation", "and goals"],
    summary: "Name the affected occupation, describe the participation or support level, and use MOHO to identify person and environmental contributors before selecting goals.",
    prompt: "What is observed, what is inferred, and which contributor is most important to test or change?",
    source: "KB 14 — formulation bridge and problem statement",
    x: 380,
    y: 305,
    radius: 23,
    requires: ["ot-process"],
    next: ["models", "interventions"],
  },
  {
    id: "interventions",
    kind: "topic",
    branch: "process",
    title: "Interventions",
    shortTitle: "Interventions",
    summary: "Choose an intervention mechanism from the formulation, then select and grade meaningful activity, environment and therapeutic approach.",
    prompt: "What should change, why should this activity help, and how will you measure that change?",
    source: "KB 04 / KB 15 — intervention and frame selection",
    x: 145,
    y: 445,
    radius: 24,
    requires: ["formulation-goals"],
    next: ["otipm-approaches", "re-evaluation", "activity-bank"],
  },
  {
    id: "otipm-approaches",
    kind: "topic",
    branch: "process",
    title: "OTIPM intervention approaches",
    shortTitle: "OTIPM approaches",
    mapLabel: ["OTIPM", "approaches"],
    summary: "Organise intervention planning using compensatory, education and teaching, acquisitional, or restorative approaches, matched to the occupational performance problem.",
    prompt: "Which approach best fits the intended occupational change, and what local teaching source supports that choice?",
    source: "Educator-specified OTIPM categories — local source to be added",
    x: 315,
    y: 455,
    radius: 23,
    requires: ["interventions"],
    next: ["re-evaluation"],
  },
  {
    id: "re-evaluation",
    kind: "topic",
    branch: "process",
    title: "Re-evaluation",
    shortTitle: "Re-evaluation",
    summary: "Review participation, performance, prompting, retention and generalisation across time. Compare change with the intended occupational outcome.",
    prompt: "What changed, under what conditions, and was the change retained or generalised?",
    source: "KB 03 / KB 14 — review and generalisation",
    x: 115,
    y: 590,
    radius: 23,
    requires: ["interventions"],
    next: ["transition-communication"],
  },
  {
    id: "transition-communication",
    kind: "topic",
    branch: "process",
    title: "Transition and communication",
    shortTitle: "Transition and communication",
    mapLabel: ["Transition", "and communication"],
    summary: "Translate findings into support needs, document uncertainty and communicate possible pathways without making a diagnosis-only placement decision.",
    prompt: "What support is required, what remains untested, and who needs this information next?",
    source: "KB 14 / KB 17 — communication and pathway fit",
    x: 300,
    y: 605,
    radius: 23,
    requires: ["re-evaluation"],
    next: ["community-partners", "octave-services"],
  },
  {
    id: "models",
    kind: "category",
    branch: "models",
    title: "Models — MOHO",
    shortTitle: "Models — MOHO",
    summary: "Use MOHO as a formulation engine to organise volition, habituation, dimensions of doing, performance capacity and environment around the occupational problem.",
    prompt: "Which MOHO component best explains the current occupational problem, and what evidence supports that inference?",
    source: "KB 01 — Model of Human Occupation",
    x: 600,
    y: 165,
    radius: 31,
    requires: ["welcome"],
    next: ["volition", "habituation", "performance-capacity", "dimensions-doing", "environment", "identity-adaptation"],
  },
  {
    id: "volition",
    kind: "topic",
    branch: "models",
    title: "Volition",
    shortTitle: "Volition",
    summary: "Understand interests, values, personal causation and drive to action through what the person approaches, attempts, repeats and sustains.",
    prompt: "What does the person's action—not only their stated intention—show about volition?",
    source: "KB 01 — Volition",
    x: 490,
    y: 300,
    radius: 22,
    requires: ["models"],
    next: ["habituation", "identity-adaptation"],
  },
  {
    id: "habituation",
    kind: "topic",
    branch: "models",
    title: "Habituation",
    shortTitle: "Habituation",
    summary: "Explore habits, roles and routines, including how illness, admission or institutional routines have shaped time use and occupational identity.",
    prompt: "Which routines or roles are disrupted, supported, unavailable or over-replaced by the patient role?",
    source: "KB 01 — Habituation",
    x: 565,
    y: 330,
    radius: 22,
    requires: ["models"],
    next: ["environment", "identity-adaptation"],
  },
  {
    id: "performance-capacity",
    kind: "topic",
    branch: "models",
    title: "Performance capacity",
    shortTitle: "Performance capacity",
    mapLabel: ["Performance", "capacity"],
    summary: "Consider underlying cognitive, physical, sensory, emotional regulation and social-cognitive functions without confusing them with observed occupational skills.",
    prompt: "Which underlying capacity may explain the observation, and what further assessment is needed before concluding?",
    source: "KB 01 — Performance Capacity",
    x: 690,
    y: 300,
    radius: 22,
    requires: ["models"],
    next: ["dimensions-doing", "standardised-assessments"],
  },
  {
    id: "dimensions-doing",
    kind: "topic",
    branch: "models",
    title: "Dimensions of doing",
    shortTitle: "Dimensions of doing",
    mapLabel: ["Dimensions", "of doing"],
    summary: "Describe occupational participation, occupational performance, and observable motor, process and social interaction skills before inferring a cause.",
    prompt: "What was directly observed at participation, performance and skill level?",
    source: "KB 01 — Dimensions of Doing",
    x: 455,
    y: 470,
    radius: 22,
    requires: ["models"],
    next: ["performance-capacity", "functional-assessments"],
  },
  {
    id: "environment",
    kind: "topic",
    branch: "models",
    title: "Environment",
    shortTitle: "Environment",
    summary: "Consider social, occupational, institutional and community environments, including family, staff beliefs, access, housing, finances, stigma and services.",
    prompt: "How might the environment be revealing, restricting or supporting the person's capacity?",
    source: "KB 01 / KB 06 — Environment",
    x: 580,
    y: 495,
    radius: 22,
    requires: ["models"],
    next: ["identity-adaptation", "community-partners"],
  },
  {
    id: "identity-adaptation",
    kind: "topic",
    branch: "models",
    title: "Occupational identity and adaptation",
    shortTitle: "Identity and adaptation",
    mapLabel: ["Identity", "and adaptation"],
    summary: "Explore valued roles, dignity, competence, identity and the participation that supports occupational adaptation and recovery.",
    prompt: "What identity is the person protecting, losing or trying to rebuild through occupation?",
    source: "KB 01 — Occupational Identity and Adaptation",
    x: 710,
    y: 470,
    radius: 22,
    requires: ["models"],
    next: ["volition", "habituation", "environment"],
  },
  {
    id: "imh-resources",
    kind: "category",
    branch: "resources",
    title: "IMH Resources",
    shortTitle: "IMH Resources",
    summary: "Find approved programme material, activity resources, scientific evidence and community pathway information while preserving source provenance.",
    prompt: "Which approved IMH or external evidence source can support this learning question, and what still needs local verification?",
    source: "Approved IMH knowledge base and maintained resource pages",
    href: "/resources",
    cta: "Open IMH Resources",
    x: 985,
    y: 165,
    radius: 31,
    requires: ["welcome"],
    next: ["octave-services", "community-partners", "scientific-evidence", "activity-bank", "department-resources"],
  },
  {
    id: "octave-services",
    kind: "topic",
    branch: "resources",
    title: "OcTAVE services",
    shortTitle: "OcTAVE services",
    mapLabel: ["OcTAVE", "services"],
    summary: "OcTAVE is a centre-based outpatient IMH OT service spanning empowerment, vocational training, job support and clinical rehabilitation programmes.",
    prompt: "Can the person travel, attend and participate, and which programme best matches their occupational needs?",
    source: "KB 17 — OcTAVE",
    x: 900,
    y: 290,
    radius: 24,
    requires: ["imh-resources"],
    next: ["empowerment", "vocational-training", "job-support", "clinical-rehabilitation"],
  },
  {
    id: "community-partners",
    kind: "topic",
    branch: "resources",
    title: "Community partners",
    shortTitle: "Community partners",
    mapLabel: ["Community", "partners"],
    summary: "Use a maintained directory of community, residential and transition options. Match support needs first and verify current eligibility and referral routes locally.",
    prompt: "What does the service offer, who is it for, and who last verified its access criteria?",
    source: "KB 17 — support-need and destination matching",
    x: 1080,
    y: 290,
    radius: 24,
    requires: ["imh-resources"],
    next: ["transition-communication", "environment"],
  },
  {
    id: "empowerment",
    kind: "topic",
    branch: "resources",
    title: "Empowerment programme",
    shortTitle: "Empowerment",
    summary: "Support routine building and meaningful leisure participation through centre-based activities such as pottery, glass painting, gardening and the available culinary programme.",
    prompt: "How could this programme support routine, volition and participation outside hospital?",
    source: "KB 17 / IMH Resources — Empowerment",
    href: "/resources/#empowerment",
    cta: "Open Empowerment resources",
    x: 805,
    y: 430,
    radius: 21,
    requires: ["octave-services"],
    next: ["habituation", "volition"],
  },
  {
    id: "vocational-training",
    kind: "topic",
    branch: "resources",
    title: "Vocational training",
    shortTitle: "Vocational training",
    mapLabel: ["Vocational", "training"],
    summary: "Use tiered vocational training and work samples in admin, cleaning, retail and food and beverage to explore work demands and support needs.",
    prompt: "Which work demands are relevant, and what does performance show about the support or training required?",
    source: "KB 17 / IMH Resources — vocational training",
    href: "/resources/#vocational",
    cta: "Open vocational resources",
    x: 900,
    y: 460,
    radius: 21,
    requires: ["octave-services"],
    next: ["job-support", "functional-assessments"],
  },
  {
    id: "job-support",
    kind: "topic",
    branch: "resources",
    title: "Job support",
    shortTitle: "Job support",
    summary: "Connect vocational exploration and training with job support and placement while clarifying the person's goals, environment and required accommodations.",
    prompt: "What support would help the person access, begin and sustain work?",
    source: "KB 17 / IMH Resources — job support and placement",
    href: "/resources/#job-support",
    cta: "Open Job Support resources",
    x: 995,
    y: 430,
    radius: 21,
    requires: ["octave-services"],
    next: ["community-partners", "environment"],
  },
  {
    id: "clinical-rehabilitation",
    kind: "topic",
    branch: "resources",
    title: "Clinical Rehabilitation Programme",
    shortTitle: "Clinical rehabilitation",
    mapLabel: ["Clinical", "rehabilitation"],
    summary: "Includes available resources for stress management, cognitive remediation and the approved eight-session Team Building Programme.",
    prompt: "Which clinical rehabilitation target is relevant, and how will learning transfer to meaningful participation?",
    source: "KB 17 / KB 20 — clinical and Team Building programmes",
    href: "/resources/#clinical-rehab",
    cta: "Open clinical rehabilitation resources",
    x: 1095,
    y: 450,
    radius: 21,
    requires: ["octave-services"],
    next: ["performance-capacity", "dimensions-doing"],
  },
  {
    id: "activity-bank",
    kind: "topic",
    branch: "resources",
    title: "Activity Bank",
    shortTitle: "Activity Bank",
    summary: "Browse reviewed activity ideas by clinical intent, participation demand, grading options and precautions.",
    prompt: "What does the activity test or train, and how will it be graded for this person and environment?",
    source: "KB 13 — Activity Library",
    href: "/activities",
    cta: "Open Activity Bank",
    x: 815,
    y: 610,
    radius: 22,
    requires: ["imh-resources"],
    next: ["interventions", "functional-assessments"],
  },
  {
    id: "department-resources",
    kind: "topic",
    branch: "resources",
    title: "Department resources",
    shortTitle: "Department resources",
    mapLabel: ["Department", "resources"],
    summary: "Approved manuals, programme guides, assessment material, documentation prompts and EPA or WBA learning resources retain their original source labels.",
    prompt: "Who owns this resource, is it approved for learner use, and when was it last reviewed?",
    source: "Approved IMH knowledge base and resource library",
    href: "/resources",
    cta: "Browse IMH Resources",
    x: 955,
    y: 640,
    radius: 22,
    requires: ["imh-resources"],
    next: ["scientific-evidence"],
  },
  {
    id: "scientific-evidence",
    kind: "topic",
    branch: "resources",
    title: "Scientific evidence",
    shortTitle: "Scientific evidence",
    mapLabel: ["Scientific", "evidence"],
    summary: "Use journal evidence to examine a claim, mechanism or intervention while separating research findings from local clinical interpretation.",
    prompt: "What question does the evidence answer, what are its limits, and how might it inform—not decide—practice?",
    source: "PubMed and uploaded journal sources",
    href: "/learn/clinical-reasoning",
    cta: "Connect reasoning with evidence",
    x: 1100,
    y: 610,
    radius: 22,
    requires: ["imh-resources"],
    next: ["standardised-assessments", "interventions"],
  },
];

const connections = [
  ["welcome", "ot-process", "primary"],
  ["welcome", "models", "primary"],
  ["welcome", "imh-resources", "primary"],
  ["ot-process", "initial-assessment", "primary"],
  ["ot-process", "functional-assessments", "primary"],
  ["ot-process", "standardised-assessments", "primary"],
  ["initial-assessment", "formulation-goals", "primary"],
  ["functional-assessments", "formulation-goals", "primary"],
  ["standardised-assessments", "formulation-goals", "primary"],
  ["formulation-goals", "interventions", "primary"],
  ["interventions", "otipm-approaches", "primary"],
  ["interventions", "re-evaluation", "primary"],
  ["otipm-approaches", "re-evaluation", "primary"],
  ["re-evaluation", "transition-communication", "primary"],
  ["models", "volition", "primary"],
  ["models", "habituation", "primary"],
  ["models", "performance-capacity", "primary"],
  ["models", "dimensions-doing", "primary"],
  ["models", "environment", "primary"],
  ["models", "identity-adaptation", "primary"],
  ["imh-resources", "octave-services", "primary"],
  ["imh-resources", "community-partners", "primary"],
  ["imh-resources", "activity-bank", "primary"],
  ["imh-resources", "department-resources", "primary"],
  ["imh-resources", "scientific-evidence", "primary"],
  ["octave-services", "empowerment", "primary"],
  ["octave-services", "vocational-training", "primary"],
  ["octave-services", "job-support", "primary"],
  ["octave-services", "clinical-rehabilitation", "primary"],
  ["formulation-goals", "models", "cross"],
  ["functional-assessments", "dimensions-doing", "cross"],
  ["standardised-assessments", "performance-capacity", "cross"],
  ["transition-communication", "community-partners", "cross"],
  ["interventions", "activity-bank", "cross"],
  ["scientific-evidence", "standardised-assessments", "cross"],
] as const;

function nodeById(id: string) {
  return learningNodes.find((node) => node.id === id)!;
}

function nodeContext(node: LearningNode) {
  if (node.kind === "root") return "Orientation";
  if (node.kind === "category") return "Main branch";
  if (node.branch === "process") return "OT Process";
  if (node.branch === "models") return "Models — MOHO";
  return "IMH Resources";
}

const evidenceBindings: Record<string, string[]> = {
  welcome: ["reflective-practice", "supervision"],
  "ot-process": ["observation", "occupational-profile", "formulation", "documentation"],
  "initial-assessment": ["occupational-profile", "observation"],
  "functional-assessments": ["observation"],
  "standardised-assessments": ["observation", "scientific-reasoning"],
  "formulation-goals": ["formulation", "occupational-profile"],
  interventions: ["session-planning", "activity-grading", "therapeutic-use"],
  "otipm-approaches": ["session-planning", "activity-grading"],
  "re-evaluation": ["observation", "reflective-practice", "documentation"],
  "transition-communication": ["formulation", "documentation"],
  models: ["formulation"], volition: ["formulation", "occupational-profile"],
  habituation: ["formulation", "occupational-profile"], "performance-capacity": ["formulation", "observation"],
  "dimensions-doing": ["observation", "formulation"], environment: ["formulation", "occupational-profile"],
  "identity-adaptation": ["occupational-profile", "reflective-practice"],
  "imh-resources": ["scientific-reasoning"], "octave-services": ["occupational-profile", "session-planning"],
  empowerment: ["session-planning", "activity-grading"], "vocational-training": ["observation", "activity-grading"],
  "job-support": ["occupational-profile", "session-planning"], "clinical-rehabilitation": ["session-planning", "activity-grading"],
  "community-partners": ["occupational-profile", "documentation"], "activity-bank": ["activity-grading", "session-planning"],
  "department-resources": ["scientific-reasoning", "documentation"], "scientific-evidence": ["scientific-reasoning"],
};

const stateRank: Record<KnowledgeState | "quiet", number> = {
  quiet: 0, expressed: 0, reflected: 1, connected: 2, applied: 3, revisited: 4, "supervisor-confirmed": 5,
};

const MAP_WIDTH = 1200;
const MAP_HEIGHT = 720;

function displayState(state: KnowledgeState | "quiet") {
  if (state === "quiet" || state === "expressed") return "Not yet captured";
  if (state === "revisited") return "Applied and revisited";
  if (state === "supervisor-confirmed") return "Supervisor confirmed";
  return state.charAt(0).toUpperCase() + state.slice(1);
}

function learningStageInterpretation(state: KnowledgeState | "quiet") {
  if (state === "reflected") return "You can reconsider this idea, but its connection to decisions or other concepts is still emerging.";
  if (state === "connected") return "You are linking this idea with other parts of practice. The next test is whether it changes a decision or action.";
  if (state === "applied") return "Your records suggest this understanding is beginning to influence what you do in practice.";
  if (state === "revisited") return "You have applied this understanding and returned to revise it in light of experience.";
  if (state === "supervisor-confirmed") return "You have applied and discussed this understanding with a supervisor; keep testing where its limits are.";
  return "The app does not yet have enough of your own reasoning to describe your understanding here.";
}

function conciseLearningIdea(value: string) {
  const plain = value
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[#*_>`~\[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return "";
  const sentence = plain.match(/^.*?[.!?](?:\s|$)/)?.[0]?.trim() ?? plain;
  return sentence.length > 180 ? `${sentence.slice(0, 177).trimEnd()}…` : sentence;
}

export function CompanionFlow() {
  const [selectedId, setSelectedId] = useState("welcome");
  const [records, setRecords] = useState<StudentRecord[]>([]);
  const [zoom, setZoom] = useState(1);
  const [focusedBranch, setFocusedBranch] = useState<LearningNode["branch"] | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; panX: number; panY: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    const sync = () => setRecords(readStudentRecords());
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("student-workspace-updated", sync);
    return () => { window.removeEventListener("storage", sync); window.removeEventListener("student-workspace-updated", sync); };
  }, []);

  const selected = nodeById(selectedId);
  const evidenceByNode = useMemo(() => new globalThis.Map(learningNodes.map((node) => {
    const ids = evidenceBindings[node.id] ?? [];
    return [node.id, records.filter((record) => {
      if (record.mapNodeIds?.length) {
        if (node.kind === "category") return record.mapNodeIds.some((id) => nodeById(id)?.branch === node.branch);
        return record.mapNodeIds.includes(node.id);
      }
      return (record.nodeIds ?? []).some((id) => ids.includes(id));
    })] as const;
  })), [records]);
  const statusByNode = useMemo(() => new globalThis.Map(learningNodes.map((node) => {
    const evidence = evidenceByNode.get(node.id) ?? [];
    const state = evidence.reduce<KnowledgeState | "quiet">((best, item) => stateRank[item.state] > stateRank[best] ? item.state : best, "quiet");
    return [node.id, state] as const;
  })), [evidenceByNode]);
  const sourcesByNode = useMemo(() => new globalThis.Map(learningNodes.map((node) => {
    const ids = evidenceBindings[node.id] ?? [];
    return [node.id, records.filter((record) => record.fileName && (record.sourceProfile?.suggestedNodeIds ?? []).some((id) => ids.includes(id)))] as const;
  })), [records]);
  const evidencedCount = [...statusByNode.values()].filter((state) => stateRank[state] > 0).length;
  const sourceCoveredCount = [...sourcesByNode.values()].filter((sources) => sources.length > 0).length;
  const selectedState = statusByNode.get(selectedId) ?? "quiet";
  const selectedEvidence = evidenceByNode.get(selectedId) ?? [];
  const selectedSources = sourcesByNode.get(selectedId) ?? [];
  const selectedSynthesis = useMemo(() => {
    const strongest = [...selectedEvidence]
      .sort((left, right) => stateRank[right.state] - stateRank[left.state] || right.updatedAt.localeCompare(left.updatedAt))
      .slice(0, 3);
    const ideas = strongest.map((item) => conciseLearningIdea(item.body)).filter(Boolean);
    const connectedNodeTitles = [...new Set(strongest.flatMap((item) => item.mapNodeIds ?? []))]
      .filter((id) => id !== selectedId)
      .map((id) => learningNodes.find((node) => node.id === id)?.shortTitle)
      .filter((title): title is string => Boolean(title))
      .slice(0, 3);
    return {
      ideas,
      connectedNodeTitles,
      stage: learningStageInterpretation(selectedState),
      provenanceCount: selectedEvidence.length,
    };
  }, [selectedEvidence, selectedId, selectedState]);
  const isOverview = focusedBranch === null;
  const visibleNodeIds = useMemo(() => new Set(learningNodes
    .filter((node) => focusedBranch ? node.branch === focusedBranch : node.kind === "category")
    .map((node) => node.id)), [focusedBranch]);
  const viewWidth = MAP_WIDTH / zoom;
  const viewHeight = (isOverview ? 360 : MAP_HEIGHT) / zoom;
  const maxPanX = (MAP_WIDTH - viewWidth) / 2;
  const maxPanY = (MAP_HEIGHT - viewHeight) / 2;
  const clampedPanX = Math.max(-maxPanX, Math.min(maxPanX, pan.x));
  const clampedPanY = Math.max(-maxPanY, Math.min(maxPanY, pan.y));
  const viewCenterY = isOverview ? 165 : MAP_HEIGHT / 2;
  const viewBox = `${(MAP_WIDTH - viewWidth) / 2 + clampedPanX} ${viewCenterY - viewHeight / 2 + clampedPanY} ${viewWidth} ${viewHeight}`;
  const branchOffsetX = focusedBranch === "process" ? 250 : focusedBranch === "resources" ? -250 : 0;

  function changeZoom(delta: number) {
    const next = Math.max(1, Math.min(1.6, Number((zoom + delta).toFixed(2))));
    setZoom(next);
    if (next === 1) {
      setFocusedBranch(null);
      setSelectedId("welcome");
      setPan({ x: 0, y: 0 });
    }
  }

  function activateNode(node: LearningNode) {
    if (suppressClickRef.current) return;
    setSelectedId(node.id);
    if (node.kind === "category") {
      setFocusedBranch(node.branch);
      setZoom((value) => Math.max(value, 1.3));
      setPan({ x: 0, y: 0 });
    }
  }

  function startDrag(event: ReactPointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || zoom <= 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, panX: clampedPanX, panY: clampedPanY, moved: false };
    setIsDragging(true);
  }

  function moveDrag(event: ReactPointerEvent<SVGSVGElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
    setPan({
      x: drag.panX - (dx / rect.width) * viewWidth,
      y: drag.panY - (dy / rect.height) * viewHeight,
    });
  }

  function endDrag(event: ReactPointerEvent<SVGSVGElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    suppressClickRef.current = drag.moved;
    dragRef.current = null;
    setIsDragging(false);
    window.setTimeout(() => { suppressClickRef.current = false; }, 0);
  }

  function resetView() {
    setZoom(1);
    setSelectedId("welcome");
    setFocusedBranch(null);
    setPan({ x: 0, y: 0 });
  }

  return (
    <div className="companion-page constellation-page">
      <header className="constellation-heading">
        <div>
          <p className="eyebrow">Your connected Mindmap</p>
          <h1>Welcome to IMH.</h1>
          <p>Start with the OT process, organise your formulation with MOHO, or open the IMH resources that support your next step.</p>
        </div>
        <div className="constellation-progress" aria-label={`${evidencedCount} ideas have learning evidence and ${sourceCoveredCount} have uploaded source context`}>
          <span>{evidencedCount} developing · {sourceCoveredCount} with sources</span>
          <div><i style={{ width: `${(evidencedCount / learningNodes.length) * 100}%` }} /></div>
        </div>
      </header>

      <section className={`constellation-workspace${selectedId !== "welcome" ? " has-panel" : ""}`} aria-label="IMH OT connected Mindmap">
        <div className="constellation-map">
          <div className="map-topline">
            <div className="map-legend" aria-label="Map key">
              <span><BookOpen className="legend-source" size={12} />Uploaded source</span>
              <span><Circle className="legend-quiet" size={12} />Not captured</span>
              <span><Circle className="legend-reflected" size={12} fill="currentColor" />Reflected</span>
              <span><Circle className="legend-connected" size={12} fill="currentColor" />Connected</span>
              <span><Check className="legend-applied" size={13} />Applied</span>
              <span><i className="legend-cross-link" />Cross-link</span>
            </div>
            <div className="map-controls">
              <button type="button" onClick={() => changeZoom(-0.15)} aria-label="Zoom out" title="Zoom out" disabled={zoom <= 1}>
                <ZoomOut size={16} />
              </button>
              <button type="button" onClick={() => changeZoom(0.15)} aria-label="Zoom in" title="Zoom in" disabled={zoom >= 1.6}>
                <ZoomIn size={16} />
              </button>
              <button type="button" onClick={resetView} aria-label="Reset map view" title="Reset map view">
                <LocateFixed size={16} />
              </button>
            </div>
          </div>

          <div className={`constellation-canvas${isOverview ? " overview" : ""}${isDragging ? " dragging" : ""}`} ref={canvasRef}>
            <svg viewBox={viewBox} role="img" aria-label="A connected Mindmap for IMH occupational therapy" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
              <defs>
                <pattern id="constellation-dots" width="42" height="42" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1.2" fill="#c7d8d1" opacity="0.13" />
                </pattern>
                <filter id="experience-glow" x="-80%" y="-80%" width="260%" height="260%">
                  <feGaussianBlur stdDeviation="8" result="blur" />
                  <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
                <filter id="complete-glow" x="-80%" y="-80%" width="260%" height="260%">
                  <feGaussianBlur stdDeviation="6" result="blur" />
                  <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
              </defs>
              <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#constellation-dots)" />
              <g transform={`translate(${branchOffsetX} 0)`}>
              <g className="constellation-lines">
                {connections.map(([fromId, toId, connectionKind]) => {
                  if (!visibleNodeIds.has(fromId) || !visibleNodeIds.has(toId)) return null;
                  const from = nodeById(fromId);
                  const to = nodeById(toId);
                  const isTraversed = stateRank[statusByNode.get(fromId) ?? "quiet"] > 0 && stateRank[statusByNode.get(toId) ?? "quiet"] > 0;
                  return (
                    <line
                      key={`${fromId}-${toId}`}
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      className={`${isTraversed ? "traversed" : "open"} ${to.branch} ${connectionKind}`}
                    />
                  );
                })}
              </g>
              <g className="constellation-nodes">
                {learningNodes.filter((node) => visibleNodeIds.has(node.id)).map((node) => {
                  const isSelected = selectedId === node.id;
                  const state = statusByNode.get(node.id) ?? "quiet";
                  const hasSource = (sourcesByNode.get(node.id)?.length ?? 0) > 0;
                  return (
                    <g
                      className={`constellation-node ${node.kind} ${node.branch} knowledge-${state}${hasSource ? " has-source" : ""}${isSelected ? " selected" : ""}`}
                      key={node.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${node.title}, ${displayState(state)}${hasSource ? ", uploaded source available" : ""}`}
                      onClick={() => activateNode(node)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          activateNode(node);
                        }
                      }}
                    >
                      {hasSource && <circle className="source-ring" cx={node.x} cy={node.y} r={node.radius + 13} />}
                      {isSelected && <circle className="selection-ring" cx={node.x} cy={node.y} r={node.radius + 8} />}
                      <circle className="node-core" cx={node.x} cy={node.y} r={node.radius} filter={stateRank[state] >= 3 ? "url(#complete-glow)" : undefined} />
                      {stateRank[state] >= 3 ? (
                        <Check className="node-symbol" x={node.x - 11} y={node.y - 11} width={22} height={22} />
                      ) : node.id === "welcome" ? (
                        <Sparkles className="node-symbol" x={node.x - 11} y={node.y - 11} width={22} height={22} />
                      ) : node.id === "imh-resources" ? (
                        <BookOpen className="node-symbol" x={node.x - 11} y={node.y - 11} width={22} height={22} />
                      ) : node.id === "ot-process" ? (
                        <ClipboardList className="node-symbol" x={node.x - 11} y={node.y - 11} width={22} height={22} />
                      ) : node.id === "models" ? (
                        <Brain className="node-symbol" x={node.x - 11} y={node.y - 11} width={22} height={22} />
                      ) : (
                        <Circle className="node-symbol" x={node.x - 6} y={node.y - 6} width={12} height={12} fill="currentColor" />
                      )}
                      <text className="node-label" x={node.x} y={node.y + node.radius + 20} textAnchor="middle">
                        {node.mapLabel ? <>
                          <tspan x={node.x}>{node.mapLabel[0]}</tspan>
                          <tspan x={node.x} dy="14">{node.mapLabel[1]}</tspan>
                        </> : node.shortTitle}
                      </text>
                    </g>
                  );
                })}
              </g>
              </g>
            </svg>
          </div>
        </div>

        {selectedId !== "welcome" ? <aside className="constellation-panel" aria-live="polite">
          <div className="constellation-panel-overview">
            <div className="panel-status-line">
              <span className={`node-state-badge knowledge-${selectedState}`}>
                {stateRank[selectedState] >= 3 ? <Check size={13} /> : <Map size={13} />}
                {displayState(selectedState)}
              </span>
              <span>{String(learningNodes.findIndex((node) => node.id === selected.id) + 1).padStart(2, "0")}</span>
            </div>
            <span className="node-source">{nodeContext(selected)} / {selected.source}</span>
            <h2>{selected.title}</h2>
            <p>{selected.summary}</p>
          </div>

          <div className="constellation-panel-context">
            <section className="understanding-synthesis" aria-label="Synthesis of your current understanding">
              <span><Sparkles size={13} />Your current understanding</span>
              {selectedSynthesis.ideas.length ? (
                <>
                  <p className="synthesis-lead">Across {selectedSynthesis.provenanceCount} learning {selectedSynthesis.provenanceCount === 1 ? "moment" : "moments"}, your clearest current idea is:</p>
                  <strong>{selectedSynthesis.ideas[0]}</strong>
                  {selectedSynthesis.ideas[1] ? <p>A related thread in your reasoning is: {selectedSynthesis.ideas[1]}</p> : null}
                </>
              ) : (
                <p className="synthesis-empty">There is not enough of your own reasoning here to form a synthesis yet. Describe one example and what you think it means.</p>
              )}
              {selectedSynthesis.connectedNodeTitles.length ? (
                <div className="synthesis-connections">
                  <small>You are connecting this with</small>
                  <div>{selectedSynthesis.connectedNodeTitles.map((title) => <span key={title}>{title}</span>)}</div>
                </div>
              ) : null}
              <div className="synthesis-stage"><small>Interpretation</small><p>{selectedSynthesis.stage}</p></div>
            </section>

            <div className="synthesis-next-question">
              <span>Question to deepen the synthesis</span>
              <p>{selected.prompt}</p>
            </div>

            {selected.id === "scientific-evidence" ? (
              <div className="mindmap-scientific-list">
                <span>Scientific articles · Singapore</span>
                {singaporeVocationalEvidenceCards.map((article) => (
                  <a key={article.id} href={article.url} target="_blank" rel="noreferrer">
                    <strong>{article.authors} · {article.year}</strong>
                    <b>{article.title}</b>
                    <p>{article.insight}</p>
                    <small>{article.studyType} · {article.limitation}</small>
                  </a>
                ))}
              </div>
            ) : null}

            <details className="synthesis-provenance">
              <summary>Why the app formed this synthesis <span>{selectedEvidence.length}</span></summary>
              <div className="mindmap-evidence-list">
                {selectedEvidence.length ? selectedEvidence.slice(0, 3).map((item) => (
                  <article key={item.id}><strong>{displayState(item.state)}</strong><b>{item.title}</b><p>{item.body}</p></article>
                )) : <p>No reasoning has been connected here yet.</p>}
              </div>
              <div className="mindmap-source-list">
                <span>Source context</span>
                {selectedSources.length ? selectedSources.slice(0, 3).map((item) => (
                  <article key={item.id}><strong><BookOpen size={11} />{item.fileName}</strong><p>{item.sourceProfile?.summary}</p></article>
                )) : <p>No uploaded source has been mapped here yet.</p>}
              </div>
            </details>
          </div>

          <div className="constellation-panel-actions">
            <Link className="constellation-primary" href="/companion">Explore this with your companion<ArrowRight size={17} /></Link>

            {selected.href && selected.cta ? <Link className="constellation-secondary" href={selected.href}>{selected.cta}<ArrowRight size={15} /></Link> : null}

            <div className="next-node-list">
              <span>Where does this connect?</span>
              {selected.next.map((nextId) => {
                const nextNode = nodeById(nextId);
                return (
                  <button type="button" key={nextId} onClick={() => activateNode(nextNode)}>
                    <span>{nextNode.shortTitle}</span>
                    <ArrowRight size={15} />
                  </button>
                );
              })}
            </div>
          </div>
        </aside> : null}
      </section>

    </div>
  );
}
