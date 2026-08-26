export type EvidenceStrength = "Review" | "Emerging" | "Individual study";

export const evidenceTopics = [
  { id: "vocational-rehabilitation", label: "Vocational rehabilitation", query: "supported employment vocational rehabilitation", patterns: /vocational|employment|employability|job\s|workplace|return to work|rtw/i },
  { id: "routine-building", label: "Routine building", query: "daily routine time use occupational balance", patterns: /routine|time use|occupational balance|habituation|daily structure|activity pattern/i },
  { id: "community-participation", label: "Community participation", query: "community participation social inclusion recovery", patterns: /community|social participation|social inclusion|community integration|recovery/i },
  { id: "self-management", label: "Self-management", query: "self management health management severe mental illness", patterns: /self.management|health management|medication|wellness|relapse|coping/i },
  { id: "activity-engagement", label: "Activity engagement", query: "meaningful activity occupational engagement", patterns: /meaningful activity|activity engagement|volition|motivation|participation|interest/i },
  { id: "activity-grading", label: "Activity grading", query: "activity grading occupational therapy", patterns: /activity grad|task grad|adaptation|prompting|cueing|task demand/i },
  { id: "therapeutic-environment", label: "Therapeutic environment", query: "therapeutic environment sensory modulation", patterns: /environment|sensory|ward|restrictive practice|milieu/i },
  { id: "cognitive-support", label: "Cognitive support", query: "cognitive remediation functional cognition", patterns: /cognitive|acls|moca|executive|memory|attention/i },
] as const;

export type EvidenceTopicId = (typeof evidenceTopics)[number]["id"];

export type EvidenceFeedCard = {
  id: string;
  title: string;
  insight: string;
  limitation: string;
  prompt: string;
  topic: string;
  topicIds: EvidenceTopicId[];
  setting: string;
  strength: EvidenceStrength;
  studyType: string;
  authors: string;
  journal: string;
  year: number;
  citations?: number;
  url: string;
  why: string;
  source: "PubMed" | "Curated preview";
};

export type EvidenceFeedResponse = {
  cards: EvidenceFeedCard[];
  live: boolean;
  generatedAt: string;
  message?: string;
};

type TextRecord = { title?: string; body?: string };
type TextConversation = { messages?: Array<{ text?: string }> };

export type EvidenceLearningContext = {
  topicIds: EvidenceTopicId[];
  topicLabels: string[];
  folderItems: number;
  chatThreads: number;
};

export const EVIDENCE_FEEDBACK_STORAGE_KEY = "ot-evidence-feed-feedback-v1";
export const EVIDENCE_INTEREST_STORAGE_KEY = "ot-evidence-current-interest-v1";

export type EvidenceReaction = "useful" | "known" | "saved" | "discuss";
export type EvidenceFeedback = Record<string, EvidenceReaction[]>;

const teamDefaults: Record<string, EvidenceTopicId[]> = {
  octave: ["vocational-rehabilitation", "routine-building", "community-participation", "self-management"],
  inpatient: ["activity-engagement", "activity-grading", "therapeutic-environment", "cognitive-support"],
};

export function inferEvidenceLearningContext(
  team: string,
  records: TextRecord[],
  conversations: TextConversation[],
  interest: string,
): EvidenceLearningContext {
  const scores = new Map<EvidenceTopicId, number>();
  const defaults = teamDefaults[team] ?? teamDefaults.inpatient;
  defaults.forEach((id, index) => scores.set(id, 6 - index));

  const scoreText = (value: string, weight: number) => {
    for (const topic of evidenceTopics) {
      if (topic.patterns.test(value)) scores.set(topic.id, (scores.get(topic.id) ?? 0) + weight);
    }
  };

  records.slice(-30).forEach((record) => scoreText(`${record.title ?? ""} ${record.body ?? ""}`, 3));
  conversations.slice(-12).forEach((conversation) => scoreText((conversation.messages ?? []).slice(-8).map((message) => message.text ?? "").join(" "), 1));
  if (interest.trim()) scoreText(interest, 8);

  const topicIds = [...scores.entries()].sort((left, right) => right[1] - left[1]).slice(0, 4).map(([id]) => id);
  return {
    topicIds,
    topicLabels: topicIds.map((id) => evidenceTopics.find((topic) => topic.id === id)?.label ?? id),
    folderItems: records.length,
    chatThreads: conversations.length,
  };
}

const inpatientEvidenceCards: EvidenceFeedCard[] = [
  {
    id: "adelle-2025-acute-ot",
    title: "What does OT contribute on an acute mental health ward?",
    insight: "A 2025 scoping review grouped the available evidence into five areas: service-user experience, activity engagement and choice, restoring function, reduced restrictive practices, and sensory modulation.",
    limitation: "A scoping review maps the available literature. It does not establish that every intervention is effective or transferable to your ward.",
    prompt: "Which of the five areas is easiest to observe directly in your current setting?",
    topic: "Meaningful activity",
    topicIds: ["activity-engagement", "therapeutic-environment"],
    setting: "Acute inpatient",
    strength: "Review",
    studyType: "Systematic scoping review",
    authors: "Adelle et al.",
    journal: "Australian Occupational Therapy Journal",
    year: 2025,
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12152405/",
    why: "Your inpatient context makes activity engagement and the therapeutic environment immediately relevant.",
    source: "Curated preview",
  },
  {
    id: "graham-2025-physical-activity",
    title: "How settled is the evidence for physical activity on acute wards?",
    insight: "A review of 12 studies involving 560 participants found that seven reported improved mental-health outcomes and two reported improved physical-health outcomes in favour of the intervention group.",
    limitation: "Interventions and reporting varied substantially, and outcome measurement contributed to a high risk of bias. The review does not support a single standard programme.",
    prompt: "What outcome would you measure before calling a ward activity helpful?",
    topic: "Activity grading",
    topicIds: ["activity-grading", "activity-engagement"],
    setting: "Acute inpatient",
    strength: "Review",
    studyType: "Systematic review",
    authors: "Graham et al.",
    journal: "International Journal of Mental Health Nursing",
    year: 2025,
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11848114/",
    why: "This connects activity selection to an observable outcome rather than assuming participation equals benefit.",
    source: "Curated preview",
  },
  {
    id: "rezaei-2025-health-management",
    title: "How broad can occupation-based health management be?",
    insight: "A systematic review found diverse approaches—including exercise, cooking, daily activity, lifestyle balance and cognitive interventions—with many studies reporting direct or indirect effects on health-management behaviour.",
    limitation: "The review identified short follow-up periods, varied protocols and common trial-design weaknesses. Treat the categories as possibilities, not a menu of proven interventions.",
    prompt: "Which activity preserves occupational meaning while testing a health-management skill?",
    topic: "Health management",
    topicIds: ["self-management", "activity-grading"],
    setting: "Severe mental illness",
    strength: "Review",
    studyType: "Systematic review",
    authors: "Rezaei et al.",
    journal: "Journal of Education and Health Promotion",
    year: 2025,
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11940089/",
    why: "This links occupation-based activity with health-management routines while preserving uncertainty.",
    source: "Curated preview",
  },
];

export const singaporeVocationalEvidenceCards: EvidenceFeedCard[] = [
  {
    id: "qing-2021-wbi-weis",
    title: "Which observed work behaviours and environmental features relate to job tenure in Singapore?",
    insight: "In retrospective data from 85 people completing a three-month employment internship, early WBI scores for cooperativeness, work habits and work quality, and WEIS ratings for time demands, supervisor interaction and workplace architecture, were associated with job tenure.",
    limitation: "The factors did not independently predict job tenure in regression analysis. The findings identify assessment and intervention targets, not a pass/fail rule for work readiness.",
    prompt: "Is the barrier best understood as a work behaviour, an environmental demand, or the fit between them?",
    topic: "Work behaviour and environment",
    topicIds: ["vocational-rehabilitation", "routine-building", "cognitive-support"],
    setting: "Singapore vocational rehabilitation",
    strength: "Individual study",
    studyType: "Retrospective observational study",
    authors: "Qing et al.",
    journal: "Australian Occupational Therapy Journal",
    year: 2021,
    url: "https://doi.org/10.1111/1440-1630.12718",
    why: "This Singapore study connects WBI work behaviour with WEIS environmental assessment and cautions against treating either as a deterministic readiness test.",
    source: "Curated preview",
  },
  {
    id: "tan-2016-job-club",
    title: "What did Singapore’s Job Club evaluation suggest about supported employment?",
    insight: "Across 1,449 placements from 2009 to 2014, 56% lasted more than two months and 47% more than three months. Integration with OT psychiatric rehabilitation coincided with an increase in placement rate from 19% to 63%, while prior vocational training predicted job tenure.",
    limitation: "This was a service evaluation rather than a controlled trial. Programme changes and outcomes cannot be assumed to have a simple causal relationship.",
    prompt: "Which part of support is aimed at placement, and which part is aimed at sustaining the worker role?",
    topic: "Supported employment",
    topicIds: ["vocational-rehabilitation", "routine-building"],
    setting: "Singapore Job Club",
    strength: "Individual study",
    studyType: "Service evaluation",
    authors: "Tan et al.",
    journal: "British Journal of Occupational Therapy",
    year: 2016,
    url: "https://doi.org/10.1177/0308022615615891",
    why: "It provides locally grounded programme evidence about placement, early tenure, vocational training and the contribution of OT task analysis and worksite support.",
    source: "Curated preview",
  },
  {
    id: "vaingankar-2021-employment-support",
    title: "What helps or obstructs employment support for young people in Singapore?",
    insight: "Employment support specialists described profiling, client-centred coaching, transitional skills, job matching, on-the-job support and coordination with clinical teams. Challenges included unclear expectations, low motivation, stigma, productivity concerns and limited employer support.",
    limitation: "The findings came from interviews with 20 professionals and represent provider perspectives; they do not establish which component causes better employment outcomes.",
    prompt: "Whose perspective is missing when vocational goals, employer expectations and clinical recommendations do not align?",
    topic: "Employment support",
    topicIds: ["vocational-rehabilitation", "community-participation", "self-management"],
    setting: "Singapore youth mental health",
    strength: "Individual study",
    studyType: "Exploratory qualitative study",
    authors: "Vaingankar et al.",
    journal: "Journal of Occupational Rehabilitation",
    year: 2021,
    url: "https://doi.org/10.1007/s10926-020-09930-x",
    why: "This local study broadens return-to-work reasoning beyond client factors to job matching, service coordination and employer context.",
    source: "Curated preview",
  },
  {
    id: "ang-2020-vocational-profile",
    title: "Which clinical factors were associated with employment among Singapore outpatients with schizophrenia?",
    insight: "Among 276 community-dwelling outpatients, 46% were employed and about half of those employed worked full-time. Greater avolition or motivation-and-pleasure impairment, positive symptoms and current physical comorbidity were associated with a lower likelihood of employment.",
    limitation: "The study was cross-sectional, so the associations do not show that changing any one factor will cause employment. Job quality and environmental opportunity also require consideration.",
    prompt: "How will you distinguish reduced opportunity, reduced capacity and difficulty translating motivation into action?",
    topic: "Employment correlates",
    topicIds: ["vocational-rehabilitation", "self-management", "cognitive-support"],
    setting: "Singapore community psychiatry",
    strength: "Individual study",
    studyType: "Cross-sectional observational study",
    authors: "Ang et al.",
    journal: "Frontiers in Psychiatry",
    year: 2020,
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7481460/",
    why: "It provides Singapore-specific evidence for considering avolition, symptoms and physical health alongside vocational and environmental assessment.",
    source: "Curated preview",
  },
  {
    id: "yang-2021-real-world-functioning",
    title: "What adds to cognition when considering real-world functioning and employment?",
    insight: "In 58 Singapore outpatients with schizophrenia, negative symptoms contributed additional information about real-world functioning and employment after accounting for neurocognition and functional capacity. Avolition-apathy added information about employment beyond functional capacity.",
    limitation: "This was a small cross-sectional study. Employment was recorded as a binary status and the results support multidimensional assessment rather than individual prediction.",
    prompt: "What do cognitive testing, performance-based capacity and observed participation each contribute to the formulation?",
    topic: "Functional cognition",
    topicIds: ["cognitive-support", "vocational-rehabilitation"],
    setting: "Singapore community psychiatry",
    strength: "Individual study",
    studyType: "Cross-sectional observational study",
    authors: "Yang et al.",
    journal: "Frontiers in Psychiatry",
    year: 2021,
    url: "https://doi.org/10.3389/fpsyt.2021.639536",
    why: "This local evidence argues against using a cognitive score alone to infer work functioning and supports integrating capacity, symptoms and real-world participation.",
    source: "Curated preview",
  },
];

const octaveEvidenceCards: EvidenceFeedCard[] = [
  ...singaporeVocationalEvidenceCards,
  {
    id: "patmisari-2024-supported-employment",
    title: "What strengthens supported employment beyond job placement?",
    insight: "An umbrella review of 26 reviews found that adding targeted interventions—such as neurocognitive therapy and job-related social-skills training—to supported employment showed positive effects on employment, job retention and some non-employment outcomes.",
    limitation: "Most included reviews focused on Individual Placement and Support. Results do not establish that every added component will transfer to OcTAVE’s service model or local labour market.",
    prompt: "Which barrier is primarily about getting a job, and which is about sustaining the worker role?",
    topic: "Vocational rehabilitation",
    topicIds: ["vocational-rehabilitation", "cognitive-support"],
    setting: "Community rehabilitation",
    strength: "Review",
    studyType: "Systematic mixed-methods umbrella review",
    authors: "Patmisari et al.",
    journal: "PLOS ONE",
    year: 2024,
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11152269/",
    why: "OcTAVE supports vocational training, job support and placement, so employment and retention evidence receives a high team-priority score.",
    source: "Curated preview",
  },
  {
    id: "perez-2023-ot-return-work",
    title: "Which OT components appear useful in return-to-work support?",
    insight: "A review of 20 studies identified vocational assessment, goal setting and self-management as recurring components. Early intervention, individualised support and responsiveness to need were proposed as important mechanisms.",
    limitation: "Seventeen studies had high risk of bias, populations covered varied health conditions, and outcome heterogeneity prevented meta-analysis.",
    prompt: "What would make a return-to-work goal specific enough to test rather than merely aspirational?",
    topic: "Return to work",
    topicIds: ["vocational-rehabilitation", "self-management"],
    setting: "Vocational rehabilitation",
    strength: "Review",
    studyType: "Systematic review",
    authors: "De Dios Pérez et al.",
    journal: "British Journal of Occupational Therapy",
    year: 2023,
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12033565/",
    why: "Your team context prioritises the mechanisms behind preparing for, returning to and sustaining work.",
    source: "Curated preview",
  },
  {
    id: "edgelow-2024-time-use",
    title: "Can examining time use help rebuild everyday routines?",
    insight: "A community mental-health scoping review described OT-originated interventions using structured reflection on daily time use, collaborative priority setting, goal planning and supported changes to activity patterns.",
    limitation: "The evidence is emerging. Routine is also shaped by social and structural constraints, so change should not be framed solely as an individual motivation problem.",
    prompt: "Which part of a person’s routine is chosen, supported, constrained or still untested?",
    topic: "Routine building",
    topicIds: ["routine-building", "community-participation"],
    setting: "Community mental health",
    strength: "Emerging",
    studyType: "Scoping review",
    authors: "Edgelow et al.",
    journal: "British Journal of Occupational Therapy",
    year: 2024,
    url: "https://pubmed.ncbi.nlm.nih.gov/39465052/",
    why: "Routine building is an OcTAVE priority, and this paper connects time-use reflection with collaborative activity-pattern change.",
    source: "Curated preview",
  },
  {
    id: "craven-2024-employer-support",
    title: "What shapes an employer’s ability to support return to work?",
    insight: "A qualitative systematic review found employer support was influenced by knowledge and attitudes, skill in supportive strategies, work accommodations, organisational context and other stakeholders.",
    limitation: "The included studies covered acquired brain injury or mental illness and employer perspectives. Findings should guide questions, not predict an individual employer’s response.",
    prompt: "Which accommodation depends on the worker, the job demands, the employer or coordination between all three?",
    topic: "Workplace support",
    topicIds: ["vocational-rehabilitation", "community-participation"],
    setting: "Return to work",
    strength: "Review",
    studyType: "Qualitative systematic review",
    authors: "Craven et al.",
    journal: "Work",
    year: 2024,
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11492066/",
    why: "OcTAVE’s work-support role makes employer and environmental factors relevant alongside individual preparation.",
    source: "Curated preview",
  },
];

export function personalisedPreviewCards(team: string, topicIds: EvidenceTopicId[]) {
  const pool = team === "octave" ? octaveEvidenceCards : inpatientEvidenceCards;
  return [...pool].sort((left, right) => {
    const scoreCard = (card: EvidenceFeedCard) => card.topicIds.reduce((score, id) => {
      const rank = topicIds.indexOf(id);
      return rank < 0 ? score : score + topicIds.length - rank;
    }, 0);
    const leftScore = scoreCard(left);
    const rightScore = scoreCard(right);
    return rightScore - leftScore;
  }).slice(0, 4);
}
