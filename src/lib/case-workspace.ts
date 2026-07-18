export type EpaCriterion = {
  id: string;
  label: string;
  prompt: string;
};

export type EpaDefinition = {
  id: string;
  code: string;
  title: string;
  criteria: EpaCriterion[];
};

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

// Draft mappings derived from the current OT knowledge base. Replace these with
// the institution's approved EPA wording before using the tracker for assessment.
export const epaDefinitions: EpaDefinition[] = [
  {
    id: "occupational-assessment",
    code: "EPA 1",
    title: "Assess occupational performance",
    criteria: [
      {
        id: "occupational-question",
        label: "Occupational question",
        prompt: "What occupation or participation issue was being explored?",
      },
      {
        id: "observed-performance",
        label: "Observed performance",
        prompt: "What was directly observed, including support or prompting required?",
      },
      {
        id: "evidence-gap",
        label: "Evidence still needed",
        prompt: "What remains unknown or requires further assessment?",
      },
    ],
  },
  {
    id: "clinical-formulation",
    code: "EPA 2",
    title: "Develop an occupational formulation",
    criteria: [
      {
        id: "occupational-impact",
        label: "Occupational impact",
        prompt: "How is occupational participation or performance affected?",
      },
      {
        id: "contributing-factors",
        label: "Contributing factors",
        prompt: "Which person, occupation or environmental factors may be contributing?",
      },
      {
        id: "uncertainty",
        label: "Uncertainty and alternatives",
        prompt: "Which parts are inference, and what alternative explanation should be tested?",
      },
    ],
  },
  {
    id: "intervention-planning",
    code: "EPA 3",
    title: "Plan and grade intervention",
    criteria: [
      {
        id: "clinical-objective",
        label: "Clinical objective",
        prompt: "What occupational change or clinical question should the activity address?",
      },
      {
        id: "activity-rationale",
        label: "Activity and rationale",
        prompt: "What activity was considered, and why does it fit this objective?",
      },
      {
        id: "grading-risk",
        label: "Grading and risk",
        prompt: "How would demand, support and risk be adjusted?",
      },
      {
        id: "outcome",
        label: "Response and next test",
        prompt: "What response was observed, and what should be tested next?",
      },
    ],
  },
  {
    id: "clinical-communication",
    code: "EPA 4",
    title: "Communicate clinical reasoning",
    criteria: [
      {
        id: "essential-evidence",
        label: "Essential evidence",
        prompt: "Which facts, support needs and changes are important to communicate?",
      },
      {
        id: "clinical-meaning",
        label: "Clinical meaning",
        prompt: "Why do these findings matter for occupational therapy?",
      },
      {
        id: "team-message",
        label: "Team message",
        prompt: "What concise recommendation or next step should be discussed?",
      },
    ],
  },
  {
    id: "reflective-practice",
    code: "EPA 5",
    title: "Use supervision and reflection",
    criteria: [
      {
        id: "feedback",
        label: "Feedback understood",
        prompt: "What feedback did you receive or seek?",
      },
      {
        id: "reflection",
        label: "Reflection",
        prompt: "What assumption, action or response would you reconsider?",
      },
      {
        id: "next-action",
        label: "Next action",
        prompt: "What specific action will you take in the next relevant opportunity?",
      },
    ],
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
