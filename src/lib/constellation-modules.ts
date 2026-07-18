export type ConstellationModule = {
  id: string;
  title: string;
  source: string;
  principle: string;
  prompt: string;
  options: [string, string, string];
  answer: number;
  feedback: string;
  resourceHref?: string;
  resourceLabel?: string;
};

export const constellationModules: ConstellationModule[] = [
  {
    id: "welcome", title: "Welcome to IMH OT", source: "Orientation hub",
    principle: "Orientate to the service context, available resources and the reasoning behind OT decisions before narrowing into a task.",
    prompt: "What is the strongest first move when entering a new IMH OT placement?",
    options: ["Learn one assessment tool in isolation", "Orientate to resources, services and clinical reasoning together", "Wait for a complete case before exploring the service"], answer: 1,
    feedback: "The three branches give you the context needed to interpret later practice.",
  },
  {
    id: "resources", title: "Resources", source: "Department and community resources",
    principle: "A useful resource has a clear owner, intended user, review date and place in the clinical workflow.",
    prompt: "Which detail most helps a student decide whether a resource is safe to use?",
    options: ["How visually polished it looks", "Who owns it and when it was reviewed", "How many pages it contains"], answer: 1,
    feedback: "Ownership and review status make local guidance traceable and maintainable.",
  },
  {
    id: "department-resources", title: "OT department resources", source: "Reference Notes - local content inventory",
    principle: "Separate approved local guidance from drafts and external reading, and show who maintains each item.",
    prompt: "Where should an unreviewed draft sit?",
    options: ["Beside approved forms without a label", "In a review queue with its status visible", "Directly in the student workflow"], answer: 1,
    feedback: "A visible review state prevents drafts from being mistaken for department guidance.",
  },
  {
    id: "community-partners", title: "Community partners", source: "KB 06 / KB 17 - community service access",
    principle: "Verify current remit, eligibility, access point and referral route rather than relying on a familiar organisation name.",
    prompt: "What should be confirmed before suggesting a community partner?",
    options: ["Only the organisation name", "Current eligibility and referral route", "Whether another student has heard of it"], answer: 1,
    feedback: "Service details change; current eligibility and access information are essential.",
  },
  {
    id: "activity-bank", title: "Activity Bank", source: "KB 13 - Activity Library",
    principle: "Choose activity from the occupational question, then grade demand, support and environment.",
    prompt: "What makes an activity clinically useful?",
    options: ["It is popular", "It tests or trains a stated clinical objective", "It takes the full session"], answer: 1,
    feedback: "The activity should serve a stated clinical question rather than fill time.",
    resourceHref: "/activities", resourceLabel: "Open Activity Bank",
  },
  {
    id: "services", title: "IMH OT Services", source: "Local service orientation",
    principle: "Service context changes what can be observed, what support is available and what OT needs to accomplish.",
    prompt: "Why should inpatient and outpatient workflows be learned separately?",
    options: ["They use unrelated professions", "Context changes access, goals and evidence", "Outpatient OT does not use clinical reasoning"], answer: 1,
    feedback: "The same person may show different occupational performance across service contexts.",
  },
  {
    id: "inpatient-ot", title: "Inpatient OT workflow", source: "KB 14 - IMH acute OT process",
    principle: "Start from the occupational question for the admission and gather functional evidence through doing within the ward context.",
    prompt: "Which is the best inpatient OT starting point?",
    options: ["A diagnosis-based activity list", "The occupational question for this admission", "A discharge destination chosen immediately"], answer: 1,
    feedback: "The occupational question directs assessment, formulation and communication.",
    resourceHref: "/learn/ot-process", resourceLabel: "Review the inpatient OT process",
  },
  {
    id: "outpatient-ot", title: "Outpatient OT workflows", source: "Reference Notes - outpatient workflow",
    principle: "Consider whether the person can access, attend, learn and generalise within the outpatient programme context.",
    prompt: "Which question is most specific to outpatient participation?",
    options: ["Can the person travel to and sustain the programme routine?", "Was the person seen on a ward?", "Which diagnosis appears first in the record?"], answer: 0,
    feedback: "Access and sustained participation are part of outpatient pathway fit.",
  },
  {
    id: "service-transitions", title: "Transitions and pathway fit", source: "KB 17 - Discharge Destination Triage",
    principle: "Connect functional support needs and untested abilities to verified service criteria without choosing by diagnosis alone.",
    prompt: "What should drive pathway selection?",
    options: ["Diagnosis alone", "Functional evidence, support needs and current criteria", "The shortest waiting list only"], answer: 1,
    feedback: "Pathway fit requires both functional evidence and verified service criteria.",
    resourceHref: "/learn/octave-pathway", resourceLabel: "Review pathway reasoning",
  },
  {
    id: "octave", title: "OcTAVE", source: "KB 17 - OcTAVE",
    principle: "OcTAVE fit includes the ability to travel, attend, learn programme routines and participate in centre-based clinical, empowerment or vocational work.",
    prompt: "Which observation best informs OcTAVE pathway fit?",
    options: ["Ability to manage attendance and programme routines", "Diagnosis title alone", "Preference for inpatient care"], answer: 0,
    feedback: "Participation requirements are central to deciding whether the pathway fits.",
    resourceHref: "/learn/octave-pathway", resourceLabel: "Explore OcTAVE pathway fit",
  },
  {
    id: "clinical-reasoning", title: "Clinical Reasoning", source: "Knowledge Base - clinical reasoning",
    principle: "Keep observed facts, clinical inference and the next test distinct so reasoning remains traceable.",
    prompt: "Which statement is a clinical inference?",
    options: ["Needed two verbal prompts to restart", "May have difficulty initiating unfamiliar routines", "Completed three of five steps"], answer: 1,
    feedback: "An inference proposes meaning; it should be linked back to observations and tested.",
    resourceHref: "/learn/clinical-reasoning", resourceLabel: "Open reasoning and journal evidence",
  },
  {
    id: "ot-process", title: "OT process and occupational questions", source: "KB 14 - OT Process",
    principle: "Move from referral and occupational profile to assessment, formulation, intervention, review and communication.",
    prompt: "What keeps the OT process occupation-centred?",
    options: ["A clear question about affected occupation and change", "Starting with a favourite activity", "Using the same assessment for every referral"], answer: 0,
    feedback: "The occupational question connects every later decision to participation and performance.",
    resourceHref: "/learn/ot-process", resourceLabel: "Follow the OT process",
  },
  {
    id: "assessment", title: "Assessment and functional observation", source: "KB 03 - Assessments",
    principle: "Combine interview, observation, activity, prompting, tools and team information while keeping scores subordinate to function.",
    prompt: "What should be recorded when prompting changes performance?",
    options: ["Only the final score", "The prompt and the resulting change", "Only whether the task was finished"], answer: 1,
    feedback: "Support-response evidence helps explain performance and plan the next test.",
    resourceHref: "/learn/observation", resourceLabel: "Learn assessment through doing",
  },
  {
    id: "models", title: "Models for psychiatric OT", source: "KB 01 - Model of Human Occupation",
    principle: "Use a model to organise evidence, not to replace evidence with labels.",
    prompt: "How should MOHO be used in a formulation?",
    options: ["To organise supported evidence about occupation", "To infer motivation from diagnosis", "To avoid considering environment"], answer: 0,
    feedback: "Models structure reasoning across person, occupation and environment while observations remain visible.",
    resourceHref: "/learn/moho-formulation", resourceLabel: "Build a MOHO formulation",
  },
  {
    id: "frames", title: "Frames of reference", source: "KB 15 - Frames of Reference",
    principle: "Select the intervention mechanism from the most relevant and modifiable contributor, not the diagnosis alone.",
    prompt: "What is the best basis for selecting a frame of reference?",
    options: ["The contributor the intervention is intended to change", "The ward's most common activity", "The diagnosis without functional evidence"], answer: 0,
    feedback: "A frame is useful when its mechanism matches the clinical target.",
    resourceHref: "/learn/for-selection", resourceLabel: "Compare frame choices",
  },
  {
    id: "crt", title: "CRT and cognitive remediation", source: "Reference Notes / KB 15 / KB 17",
    principle: "Connect cognitive strategy practice to meaningful occupational performance and test whether learning transfers.",
    prompt: "What completes the reasoning chain for CRT?",
    options: ["A cognitive exercise score only", "A target, learning strategy and test of functional transfer", "Attendance without occupational observation"], answer: 1,
    feedback: "Cognitive change matters when its relationship to functional performance is examined.",
    resourceHref: "/learn/cognitive-functional-bridge", resourceLabel: "Connect cognition to function",
  },
  {
    id: "psychiatric-rehab", title: "Psychiatric rehabilitation knowledge", source: "KB 04 / KB 09 - Intervention and Rehab Potential",
    principle: "Review change across person, activity, environment and time, including the support that allowed performance to emerge.",
    prompt: "Which evidence best supports rehabilitation potential?",
    options: ["Diagnosis alone", "Change under graded support across repeated occupation", "One unstructured impression"], answer: 1,
    feedback: "Response to graded support across time is more useful than a fixed label.",
    resourceHref: "/learn/rehab-review", resourceLabel: "Review rehabilitation evidence",
  },
];

export function getConstellationModule(id: string) {
  return constellationModules.find((module) => module.id === id);
}
