export const FEATURE_TOUR_VERSION = 1;
export const ONBOARDING_DRAFT_VERSION = 3;

// Teaching examples, not approved programme protocols or referral criteria.
export const orientationProgrammes = [
  { id: "empowerment", title: "Empowerment", short: "Routine, meaningful leisure and confidence through participation", tone: "green", purpose: "Explore interests and build a meaningful, repeatable pattern of participation outside the home.", example: "Choose a leisure activity, plan when to attend, try it with support and reflect on the experience.", observe: "Initiation, enjoyment, attendance, follow-through and how much support helps the person participate." },
  { id: "team-building", title: "Team Building", short: "Communication, asking for help and participating with others", tone: "blue", purpose: "Create opportunities to practise interacting and working towards a shared goal with other people.", example: "Work together on a small group task that involves taking turns, asking for help and agreeing on roles.", observe: "Initiating conversation, listening, help-seeking, coordination and response to disagreement or feedback." },
  { id: "stress-management", title: "Stress Management", short: "Understanding stress responses and practising coping strategies", tone: "gold", purpose: "Explore how stress affects participation and practise strategies the person finds useful.", example: "Notice a stressful situation, identify early signs, try a coping strategy and review whether it helped.", observe: "Recognition of stress, choice and use of coping strategies, and whether participation can continue." },
  { id: "crt", title: "Cognitive Remediation Training", short: "Practice targeting identified cognitive performance needs", tone: "violet", purpose: "Explore strategies for identified cognitive difficulties that affect everyday participation.", example: "Practise an attention, memory or planning strategy and discuss how it might transfer to a meaningful task.", observe: "The specific cognitive demand, strategies used, support needed and transfer beyond the practice activity." },
  { id: "vocational-training", title: "Vocational Training", short: "Graded practice of work tasks and work routines", tone: "coral", purpose: "Explore work demands through graded tasks and routines, matched to the person's goals and current participation.", example: "Try a simulated work task with agreed expectations, then review pace, accuracy, interaction and support.", observe: "Consistency, task performance, coping, social participation and response to changes in work demands." },
  { id: "job-placement", title: "Job Placement / JPO", short: "Job exploration, matching and employment support when ready", tone: "slate", purpose: "Explore job matching and employment support with the person, OT and Job Placement Officer when relevant.", example: "Discuss work preferences, possible job demands, accommodations and the support needed to sustain employment.", observe: "The person's priorities and readiness, fit with workplace demands, and what the OT and JPO need to clarify together." },
] as const;

export type ProgrammeId = (typeof orientationProgrammes)[number]["id"];
export type OrientationProgramme = (typeof orientationProgrammes)[number];

export type OnboardingDraft = {
  version: number;
  welcomeSeen: boolean;
  step: number;
  answers: string[];
  selectedProgrammes: ProgrammeId[];
  programmeRationales: Partial<Record<ProgrammeId, string>>;
  takeaway: string;
  completedAt?: string;
};

export function onboardingDraftKey(profileId: string) {
  return `tlc-required-onboarding-v${ONBOARDING_DRAFT_VERSION}:${profileId}`;
}

export function readOnboardingDraft(storage: Pick<Storage, "getItem">, profileId: string): OnboardingDraft | null {
  try {
    const saved = JSON.parse(storage.getItem(onboardingDraftKey(profileId)) ?? "null");
    if (!saved || saved.version !== ONBOARDING_DRAFT_VERSION || !Array.isArray(saved.answers)) return null;
    const selectedProgrammes: ProgrammeId[] = Array.isArray(saved.selectedProgrammes)
      ? [...new Set(saved.selectedProgrammes.filter((id: unknown): id is ProgrammeId => orientationProgrammes.some((programme) => programme.id === id)))] as ProgrammeId[]
      : [];
    return {
      version: ONBOARDING_DRAFT_VERSION,
      welcomeSeen: saved.welcomeSeen === true,
      step: Number.isInteger(saved.step) ? Math.max(0, Math.min(12, saved.step)) : 0,
      answers: Array.from({ length: 5 }, (_, i) => typeof saved.answers[i] === "string" ? saved.answers[i] : ""),
      selectedProgrammes,
      programmeRationales: Object.fromEntries(selectedProgrammes.map((id) => [id, typeof saved.programmeRationales?.[id] === "string" ? saved.programmeRationales[id] : ""])),
      takeaway: typeof saved.takeaway === "string" ? saved.takeaway : "",
      completedAt: typeof saved.completedAt === "string" ? saved.completedAt : undefined,
    };
  } catch { return null; }
}

export function featureTourKey(profileId: string) {
  return `tlc-feature-tour-v${FEATURE_TOUR_VERSION}:${profileId}`;
}
