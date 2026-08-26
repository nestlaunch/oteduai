export type EpaDefinition = {
  id: string;
  code: string;
  title: string;
  assessmentMethods: EpaAssessmentMethod[];
};

export type EpaAssessmentMethod =
  | "Short practice observation"
  | "Entrustment-based discussion"
  | "Case notes evaluation"
  | "Observation of group therapy";

export type ActivityIdea = {
  id: string;
  title: string;
  intents: string[];
  usefulWhen: string;
  observes: string[];
  clinicalCheck: string;
  videos: Array<{ label: string; url: string }>;
};

export type ActivityCategory = {
  id: string;
  title: string;
  summary: string;
  clinicalLens: string;
  image: string;
  accent: "green" | "coral" | "yellow" | "blue";
  ideaIds: string[];
};

// Approved titles transcribed from OT EPA Handbook v1_Jan 2025. The tracker
// organises formative encounters only; it must not make entrustment decisions.
export const epaDefinitions: EpaDefinition[] = [
  {
    id: "occupational-assessment",
    code: "EPA 1",
    title: "Assessing occupational performance of an individual",
    assessmentMethods: ["Short practice observation", "Entrustment-based discussion", "Case notes evaluation"],
  },
  {
    id: "therapy-planning",
    code: "EPA 2",
    title: "Planning therapy to maximise occupational participation",
    assessmentMethods: ["Entrustment-based discussion", "Case notes evaluation"],
  },
  {
    id: "therapy-implementation",
    code: "EPA 3",
    title: "Implementing therapy to maximise participation in meaningful occupation(s)",
    assessmentMethods: ["Short practice observation", "Entrustment-based discussion", "Case notes evaluation", "Observation of group therapy"],
  },
  {
    id: "transition-of-care",
    code: "EPA 4",
    title: "Planning for transition of care to support occupational transition",
    assessmentMethods: ["Entrustment-based discussion"],
  },
  {
    id: "patient-education",
    code: "EPA 5",
    title: "Conducting education for patient, client, or caregivers",
    assessmentMethods: ["Short practice observation", "Entrustment-based discussion", "Case notes evaluation"],
  },
];

export const activityIntents = [
  "Engagement",
  "Assessment",
  "Social participation",
  "Discharge readiness",
  "Activation",
  "Generalisation",
];

export const activityIdeas: ActivityIdea[] = [
  {
    id: "simple-craft-magic",
    title: "Simple craft magic",
    intents: ["Engagement", "Assessment", "Social participation"],
    usefulWhen: "A low-demand tabletop entry point may help reveal interest, initiation or learning support needs.",
    observes: ["Initiation", "Attention", "Following demonstration", "Error awareness", "Volition"],
    clinicalCheck: "Preserve adult dignity and grade the task before interpreting limited participation.",
    videos: [
      {
        label: "7 easy magic tricks for beginners",
        url: "https://www.youtube.com/watch?v=hV8x6CiFPiU",
      },
    ],
  },
  {
    id: "sleight-of-hand-magic",
    title: "Sleight-of-hand magic",
    intents: ["Engagement", "Social participation"],
    usefulWhen: "Curiosity and a different interpersonal role may support engagement before deeper work.",
    observes: ["Frustration tolerance", "Response to novelty", "Social reciprocity", "Reflection"],
    clinicalCheck: "Use collaboratively and avoid any tone that could feel humiliating or deceptive.",
    videos: [
      {
        label: "52Kards: Intro to card magic",
        url: "https://www.youtube.com/watch?v=WXLUxew44B8",
      },
    ],
  },
  {
    id: "meal-preparation",
    title: "Meal preparation",
    intents: ["Assessment", "Discharge readiness", "Generalisation"],
    usefulWhen: "A concrete daily task is needed to explore planning, safety and community support needs.",
    observes: ["Sequencing", "Safety", "Money management", "Error correction", "Endurance"],
    clinicalCheck: "Match task complexity and supervision to known risks and the purpose of assessment.",
    videos: [
      {
        label: "OT-V: Making life simpler and safer in the kitchen",
        url: "https://www.youtube.com/watch?v=EvGpu1QIPEg",
      },
    ],
  },
  {
    id: "mahjong",
    title: "Mahjong",
    intents: ["Engagement", "Social participation"],
    usefulWhen: "A familiar adult leisure activity may support identity, peer connection and spontaneous participation.",
    observes: ["Initiation", "Turn-taking", "Attention", "Social confidence", "Reciprocity"],
    clinicalCheck: "Check familiarity, preference and group fit rather than assuming cultural relevance.",
    videos: [
      {
        label: "How to play Singapore Mahjong: Part 1",
        url: "https://www.youtube.com/watch?v=OkADsiLMcTk",
      },
    ],
  },
  {
    id: "sensory-strategies",
    title: "Sensory and movement strategies",
    intents: ["Activation", "Engagement"],
    usefulWhen: "Arousal or movement readiness appears to be limiting access to occupational activity.",
    observes: ["Arousal change", "Movement initiation", "Readiness", "Response to sensory input"],
    clinicalCheck: "Consider individual preference, contraindications and the transition into purposeful activity.",
    videos: [
      {
        label: "Exploring your senses: guided meditation",
        url: "https://www.youtube.com/watch?v=LZk5VeJY9yQ",
      },
    ],
  },
  {
    id: "mock-up-flat",
    title: "Mock-up flat tasks",
    intents: ["Assessment", "Discharge readiness", "Generalisation"],
    usefulWhen: "Performance needs to be tested beyond the ward routine in a more home-like environment.",
    observes: ["Routine sequencing", "Safety", "ADL and IADL performance", "Adaptation", "Support required"],
    clinicalCheck: "Clarify which environmental difference is being tested and avoid overgeneralising one performance.",
    videos: [
      {
        label: "OT-V: Home modifications on a dime",
        url: "https://www.youtube.com/watch?v=5LGbDQ8Y5ZA",
      },
    ],
  },
];

export const activityCategories: ActivityCategory[] = [
  {
    id: "creative-participation",
    title: "Creative participation",
    summary: "Use curiosity, making and familiar leisure to support engagement and observe participation.",
    clinicalLens: "Begin with preference and adult dignity. Watch how initiation, learning, frustration tolerance and social reciprocity change when the task is graded.",
    image: "/activity-categories/creative-participation.svg",
    accent: "coral",
    ideaIds: ["simple-craft-magic", "sleight-of-hand-magic", "mahjong"],
  },
  {
    id: "everyday-living",
    title: "Everyday living",
    summary: "Explore practical routines, safety and support needs through recognisable daily occupations.",
    clinicalLens: "Name the functional question before choosing the task. Record the support, environment and task demand that changed performance.",
    image: "/activity-categories/everyday-living.svg",
    accent: "green",
    ideaIds: ["meal-preparation", "mock-up-flat", "sensory-strategies"],
  },
  {
    id: "activation-regulation",
    title: "Activation and regulation",
    summary: "Build readiness for occupation when arousal, energy or movement initiation is limiting participation.",
    clinicalLens: "Regulation is a bridge into meaningful occupation, not the endpoint. Observe whether the strategy improves access to the next task.",
    image: "/activity-categories/activation-regulation.svg",
    accent: "yellow",
    ideaIds: ["sensory-strategies", "simple-craft-magic", "meal-preparation"],
  },
  {
    id: "social-community",
    title: "Social and community participation",
    summary: "Use shared activity to explore roles, confidence, reciprocity and readiness beyond the ward.",
    clinicalLens: "Choose an activity with a credible social role and cultural fit. Avoid interpreting quiet participation without checking familiarity and preference.",
    image: "/activity-categories/social-community.svg",
    accent: "blue",
    ideaIds: ["mahjong", "sleight-of-hand-magic", "mock-up-flat"],
  },
];
