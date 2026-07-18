export type LearningModule = {
  slug: string;
  number: string;
  title: string;
  description: string;
  duration: string;
  source: string;
  principle: string;
  prompt: string;
  options: string[];
  answer: number;
  feedback: string;
};

export const learningModules: LearningModule[] = [
  {
    slug: "ot-process",
    number: "01",
    title: "Translate the referral into an occupational question",
    description: "Clarify what the IMH team is asking before deciding what OT should assess or change.",
    duration: "5 min",
    source: "KB 14 - OT Process and Clinical Reasoning Workflow",
    principle: "Do not jump from diagnosis or a referral label to intervention. Name the occupation affected and the change required for safer, more meaningful or more independent participation.",
    prompt: "The team asks, 'Does this person have rehab potential?' What should OT clarify first?",
    options: [
      "Which programme has an available place?",
      "Which occupational participation is affected and what needs to change?",
      "Which diagnosis best explains the presentation?",
    ],
    answer: 1,
    feedback: "The referral becomes useful to OT only when it is translated into an occupational question.",
  },
  {
    slug: "occupational-profile",
    number: "02",
    title: "Build the occupational profile in context",
    description: "Connect previous roles and time use with the current ward routine, environment and stated or observed goals.",
    duration: "6 min",
    source: "KB 14 - Occupational Profile; KB 03 - First Contact Flow",
    principle: "Profile the person across life before admission, the current ward routine and the life they hope to return to. Goals may be visible through action even when they are not easily verbalised.",
    prompt: "Which information most directly helps reveal occupational identity and habituation?",
    options: [
      "Previous roles, time use and current ward routine",
      "Diagnosis and medication list alone",
      "The first activity available in the department",
    ],
    answer: 0,
    feedback: "Roles, routines, values and time use show how admission and the ward environment have changed occupation.",
  },
  {
    slug: "observation",
    number: "03",
    title: "Assess through doing in the ward",
    description: "Combine team information, respectful engagement, activity and observation to establish baseline and support required.",
    duration: "7 min",
    source: "KB 03 - Assessments",
    principle: "Assessment is not only a tool score or interview. Observe activity, prompting, response to the therapist, environmental fit and change over time.",
    prompt: "Which note is an observed fact suitable for the assessment baseline?",
    options: [
      "The person has poor motivation.",
      "The person began the task after a demonstration and two specific prompts.",
      "The person has executive dysfunction.",
    ],
    answer: 1,
    feedback: "The task response and prompting level are observable. Motivation and executive function require cautious formulation or further testing.",
  },
  {
    slug: "cognitive-functional-bridge",
    number: "04",
    title: "Bridge cognitive tools to functional assessment",
    description: "Use ACLS, MoCA or another relevant tool only when indicated, then test what the result means during discharge-relevant doing.",
    duration: "7 min",
    source: "KB 03 - Cognitive Screening to Functional Assessment Workflow",
    principle: "A cognitive score generates a hypothesis about learning and support needs. Functional assessment tests whether that hypothesis appears in the occupation required by a possible destination.",
    prompt: "After ACLS suggests difficulty learning through trial and error, what is the strongest next step?",
    options: [
      "Choose a destination from the score",
      "Document permanent incapacity",
      "Test learning, prompting and retention in a relevant functional task",
    ],
    answer: 2,
    feedback: "Observe whether predicted support needs appear during doing and whether learning is retained or generalised.",
  },
  {
    slug: "moho-formulation",
    number: "05",
    title: "Formulate the occupational problem with MOHO",
    description: "Organise volition, habituation, dimensions of doing, performance capacity and environment without collapsing one into another.",
    duration: "8 min",
    source: "KB 01 - Model of Human Occupation; KB 14 - MOHO Formulation",
    principle: "Describe participation, performance and observable skills first. Infer performance-capacity contributors cautiously and keep ward, social and service environments visible.",
    prompt: "Repeated specific prompts during meal preparation are primarily evidence of what?",
    options: [
      "Observed support required during occupational performance",
      "Confirmed executive dysfunction",
      "Low volition",
    ],
    answer: 0,
    feedback: "Prompting level is observed doing. It may suggest a capacity issue, but that remains an inference to test.",
  },
  {
    slug: "for-selection",
    number: "06",
    title: "Select a frame from the contributing factor",
    description: "Use MOHO to locate the problem, then select the treatment mechanism that targets the most modifiable contributor.",
    duration: "7 min",
    source: "KB 15 - Frames of Reference Selection",
    principle: "Do not select a frame because of diagnosis. Select behavioural, cognitive behavioural, social cognition, rehabilitative, sensory, physical or environmental approaches because they fit the contributing factor.",
    prompt: "A ward routine and demand style are maintaining ADL avoidance. Which direction fits best?",
    options: [
      "Behavioural and environmental work with intentional therapeutic use of self",
      "A frame selected only from the psychiatric diagnosis",
      "Cognitive remediation without observing ADL performance",
    ],
    answer: 0,
    feedback: "The intervention mechanism should address the antecedents, routine, environment and relationship shaping participation.",
  },
  {
    slug: "intervention-planning",
    number: "07",
    title: "Plan activity, grading, relationship and environment",
    description: "State what the activity will test and train, how it will be graded, and how change will be measured.",
    duration: "7 min",
    source: "KB 04 - Interventions; KB 07 - Therapeutic Use of Self",
    principle: "An activity is not therapeutic merely because the person is occupied. It must connect to needs, values, roles, performance capacity and environment with a clear measure of change.",
    prompt: "Which plan is clinically complete?",
    options: [
      "Try mahjong because it is engaging.",
      "Use mahjong to observe initiation and reciprocity, grade social demand, and track prompting and sustained participation.",
      "Offer whichever activity is easiest to prepare.",
    ],
    answer: 1,
    feedback: "The selected activity has a clinical purpose, grading strategy and observable outcome.",
  },
  {
    slug: "implementation",
    number: "08",
    title: "Implement, observe and reflect after doing",
    description: "Create an entry point, preserve dignity, use prompting and therapeutic mode intentionally, then reflect on the experience.",
    duration: "6 min",
    source: "KB 04 - Implementation; KB 07 - Therapeutic Use of Self",
    principle: "Avoid early failure when volition is fragile. Grade one demand at a time, record support required and link reflection back to habit, role, identity or environment.",
    prompt: "The person does not initiate after a specific verbal prompt. What is a reasonable next support?",
    options: [
      "Conclude there is no rehab potential",
      "Demonstrate the step, then invite another attempt",
      "End all activity-based assessment",
    ],
    answer: 1,
    feedback: "Demonstration can support successful doing without automatically removing autonomy.",
  },
  {
    slug: "rehab-review",
    number: "09",
    title: "Review change, retention and generalisation",
    description: "Use change across activity, person, environment and time to discuss rehab potential and what remains untested.",
    duration: "7 min",
    source: "KB 09 - Rehab Potential and Triaging",
    principle: "Rehab potential is not assigned before trying. Record what changed, what support changed it, whether learning was retained and whether it generalised.",
    prompt: "Which finding is stronger evidence when discussing limited rehab potential?",
    options: [
      "One refusal during an unfamiliar activity",
      "Poor self-care on admission",
      "No change across different activities, people and environments despite graded trials",
    ],
    answer: 2,
    feedback: "Lack of change across deliberately varied conditions is more informative than a label based on one presentation.",
  },
  {
    slug: "octave-pathway",
    number: "10",
    title: "Match support needs to local pathway fit",
    description: "Consider OcTAVE and other local destinations from functional support, access, risk and service fit, then communicate uncertainty to the MDT.",
    duration: "9 min",
    source: "KB 17 - Discharge Destination Triage",
    principle: "OcTAVE is a centre-based outpatient IMH OT service. Fit depends on travel, attendance and participation in programmes; it is one possible pathway, not a default destination or a substitute for MDT decisions.",
    prompt: "Which evidence is most relevant when considering OcTAVE?",
    options: [
      "Diagnosis alone",
      "Ability to travel, attend, learn programme routines and participate in outpatient or vocational activity",
      "Whether inpatient OT has an open appointment",
    ],
    answer: 1,
    feedback: "OcTAVE fit is linked to centre access and participation needs such as routine building, leisure, cognitive remediation or vocational support.",
  },
];

export function getLearningModule(slug: string) {
  return learningModules.find((module) => module.slug === slug);
}
