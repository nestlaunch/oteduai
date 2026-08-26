export type ApplicationPrompt = {
  question: string;
  shortLabel: string;
  concepts: string[];
  nodeIds: string[];
  mapNodeIds: string[];
  caseStudy?: { title: string; body: string };
};

export type LearningModule = {
  slug: string;
  number: string;
  title: string;
  description: string;
  duration: string;
  source: string;
  principle: string;
  applicationPrompts: ApplicationPrompt[];
};

export const learningModules: LearningModule[] = [
  {
    slug: "foundations",
    number: "00",
    title: "Orientate yourself to vocational rehabilitation",
    description: "Begin with what you currently think about work, routine, cognition, assessment and context. There are no model answers here: the companion uses your responses to offer concepts and questions that may help you enter placement with curiosity.",
    duration: "15–20 min",
    source: "Pre-placement reflective orientation",
    principle: "Your answers form a private, provisional starting point. They are not a test, a competence judgement or evidence that you have learned or applied a concept. You will be invited to revisit these ideas as placement gives you real experiences, service-user perspectives and supervision.",
    applicationPrompts: [
      {
        question: "What do you understand by the term routine building, and how does it play a part in vocational rehabilitation?",
        shortLabel: "Routine and work habits",
        concepts: ["Habituation", "Occupational profile", "Intervention planning", "Vocational rehabilitation"],
        nodeIds: ["occupational-profile", "session-planning", "activity-grading"],
        mapNodeIds: ["habituation", "interventions", "job-support", "vocational-training"],
      },
      {
        question: "How can the environment support or create obstacles to vocational training or work?",
        shortLabel: "Environment and work",
        concepts: ["Environment", "Social support", "Transport", "Work demands"],
        nodeIds: ["occupational-profile", "formulation"],
        mapNodeIds: ["environment", "initial-assessment", "vocational-training", "job-support"],
      },
      {
        question: "What are some areas you would observe during initial, vocational or cognitive assessments?",
        shortLabel: "Observation during assessment",
        concepts: ["Assessment", "Dimensions of doing", "Performance skills", "Clinical observation"],
        nodeIds: ["observation", "scientific-reasoning"],
        mapNodeIds: ["initial-assessment", "functional-assessments", "dimensions-doing", "performance-capacity"],
      },
      {
        question: "What information would you need to obtain about the client’s work history?",
        shortLabel: "Work history",
        concepts: ["Work tenure", "Industry and role", "Reasons for leaving", "Coping strategies"],
        nodeIds: ["occupational-profile"],
        mapNodeIds: ["initial-assessment", "volition", "habituation", "environment"],
      },
      {
        question: "What would you like to find out from a client after administering a vocational or cognitive assessment with them?",
        shortLabel: "Client’s assessment experience",
        concepts: ["Self-rating", "Task experience", "Perceived difficulty", "Strategies used"],
        nodeIds: ["therapeutic-use", "reflective-practice", "observation"],
        mapNodeIds: ["functional-assessments", "volition", "environment"],
      },
      {
        question: "Derrick has been referred for job placement and exploration. Discuss your plans for Derrick.",
        shortLabel: "Case study: Derrick",
        concepts: ["Occupational profile", "Routine", "Coping", "Vocational exploration", "Environment"],
        nodeIds: ["occupational-profile", "observation", "formulation", "session-planning"],
        mapNodeIds: ["initial-assessment", "habituation", "environment", "vocational-training", "job-support"],
        caseStudy: {
          title: "Derrick",
          body: "Derrick is a 45-year-old man diagnosed with schizophrenia and anxiety. His last job was four years ago as service crew in an F&B establishment. He left after about one month because he was unable to cope with the fast-paced environment. Since then, he has stayed home most of the time and mainly uses his phone. He goes out to buy meals and usually sleeps from 10 pm to 10 am. Derrick lives with his 68-year-old mother in a three-room flat in Clementi. His father has died, and his younger sister lives separately with her family.",
        },
      },
      {
        question: "You are seeing Amanda for an initial assessment two weeks after discharge. Discuss your plans for Amanda.",
        shortLabel: "Case study: Amanda",
        concepts: ["Relapse and recovery", "Initial assessment", "Stressors", "Job placement", "Support needs"],
        nodeIds: ["occupational-profile", "observation", "formulation", "session-planning"],
        mapNodeIds: ["initial-assessment", "environment", "vocational-training", "job-support"],
        caseStudy: {
          title: "Amanda",
          body: "Amanda previously worked as a retail assistant at 7-Eleven for 11 months with support from OcTAVE. Recent stressors at home contributed to a relapse and a hospital admission of about two months. She has now been discharged and referred back to OcTAVE for job placement. It is two weeks after discharge.",
        },
      },
    ],
  },
];

export function getLearningModule(slug: string) {
  return learningModules.find((module) => module.slug === slug);
}
