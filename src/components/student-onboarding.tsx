"use client";

import Image from "next/image";
import {
  ArrowLeft, ArrowRight, BookOpenCheck, BriefcaseBusiness, CalendarDays, Check,
  ClipboardCheck, Clock3, HeartHandshake, Lightbulb, LogOut,
  RotateCcw, Route, ShieldCheck, Sparkles, Sprout,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ProgrammePlanner } from "@/components/programme-planner";
import { accountApi } from "@/lib/account-api";
import { featureTourKey, ONBOARDING_DRAFT_VERSION as DRAFT_VERSION, onboardingDraftKey as draftKey, orientationProgrammes as programmes, readOnboardingDraft, type OnboardingDraft, type ProgrammeId } from "@/lib/onboarding";
import { learningModules } from "@/lib/learning";
import { PROFILE_STORAGE_KEY } from "@/lib/profile";

const onboardingQuestions = learningModules[0].applicationPrompts.slice(0, 5);
const LAST_STEP = 12;

const empowermentTimetable = [
  { day: "Monday", time: "9:30–11:30", session: "Weekly reset", activity: "Check in, choose one meaningful leisure goal and build it into a realistic weekly routine." },
  { day: "Tuesday", time: "10:00–12:00", session: "Try and notice", activity: "Sample an interest-based activity, then notice enjoyment, effort, confidence and support needed." },
  { day: "Wednesday", time: "2:00–3:30", session: "Community participation", activity: "Plan and carry out a simple community activity using transport, time and coping preparation." },
  { day: "Thursday", time: "10:00–11:30", session: "Coping in action", activity: "Practise responding to a change, setback or social demand while staying engaged in the activity." },
  { day: "Friday", time: "11:00–12:00", session: "Reflect and shape next week", activity: "Review what supported participation and agree on one graded change for the following week." },
];

function emptyDraft(): OnboardingDraft {
  return { version: DRAFT_VERSION, welcomeSeen: false, step: 0, answers: onboardingQuestions.map(() => ""), selectedProgrammes: [], programmeRationales: {}, takeaway: "" };
}

function sectionForStep(step: number) {
  if (step <= 4) return "Your starting point";
  if (step <= 11) return "Derrick’s story";
  return "Your next chapter";
}

function programmeById(id: ProgrammeId) {
  return programmes.find((programme) => programme.id === id)!;
}

export function StudentOnboarding() {
  const router = useRouter();
  const [profileId, setProfileId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [draft, setDraft] = useState<OnboardingDraft>(emptyDraft);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [restartArmed, setRestartArmed] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void accountApi.profile("student").then(async (result) => {
        if (!result.profile || result.profile.role !== "student") { router.replace("/login"); return; }
        if (result.profile.team !== "octave") { router.replace("/workspace"); return; }
        setProfileId(result.user.id);
        setStudentName(result.user.name);
        try {
          const saved = readOnboardingDraft(window.localStorage, result.user.id);
          if (saved) setDraft(saved);
        } catch { /* Start with a clean private draft. */ }
        setReady(true);
      }).catch(() => router.replace("/login"));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  function persist(next: OnboardingDraft) {
    setDraft(next);
    if (profileId) window.localStorage.setItem(draftKey(profileId), JSON.stringify(next));
    setError(""); setRestartArmed(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateAnswer(index: number, value: string) {
    const answers = draft.answers.map((answer, answerIndex) => answerIndex === index ? value : answer);
    const next = { ...draft, answers };
    setDraft(next);
    if (profileId) window.localStorage.setItem(draftKey(profileId), JSON.stringify(next));
  }

  function updatePlan(next: OnboardingDraft) {
    setDraft(next);
    if (profileId) window.localStorage.setItem(draftKey(profileId), JSON.stringify(next));
    setError("");
  }

  function addProgramme(id: ProgrammeId) {
    if (!draft.selectedProgrammes.includes(id)) updatePlan({ ...draft, selectedProgrammes: [...draft.selectedProgrammes, id] });
  }

  function removeProgramme(id: ProgrammeId) {
    const rationales = { ...draft.programmeRationales }; delete rationales[id];
    updatePlan({ ...draft, selectedProgrammes: draft.selectedProgrammes.filter((item) => item !== id), programmeRationales: rationales });
  }

  function updateRationale(id: ProgrammeId, value: string) {
    updatePlan({ ...draft, programmeRationales: { ...draft.programmeRationales, [id]: value } });
  }

  function next() { persist({ ...draft, step: Math.min(LAST_STEP, draft.step + 1) }); }
  function back() { persist({ ...draft, step: Math.max(0, draft.step - 1) }); }

  async function finish() {
    if (saving) return;
    setSaving(true); setError("");
    try {
      await accountApi.completeOnboarding();
      persist({ ...draft, completedAt: new Date().toISOString(), step: LAST_STEP });
      router.push("/workspace"); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "The orientation could not be completed."); }
    finally { setSaving(false); }
  }

  async function signOut() {
    try { await accountApi.signOut("student"); } catch { /* Clear the local shell even if the preview is stopping. */ }
    window.localStorage.removeItem(PROFILE_STORAGE_KEY); router.replace("/login");
  }

  async function restartOrientation() {
    if (!profileId || saving) return;
    if (!restartArmed) { setRestartArmed(true); return; }
    setSaving(true); setError("");
    try {
      await accountApi.resetOnboarding();
      window.localStorage.removeItem(draftKey(profileId));
      window.localStorage.removeItem(featureTourKey(profileId));
      setDraft(emptyDraft()); setRestartArmed(false); window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (caught) { setError(caught instanceof Error ? caught.message : "The orientation could not be restarted."); }
    finally { setSaving(false); }
  }

  if (!ready) return <div className="onboarding-loading"><span className="brand-mark">TLC</span><p>Preparing your orientation…</p></div>;

  const progress = draft.welcomeSeen ? ((draft.step + 1) / (LAST_STEP + 1)) * 100 : 0;
  const activeQuestion = draft.welcomeSeen && draft.step <= 4 ? onboardingQuestions[draft.step] : null;
  const activeAnswer = draft.step <= 4 ? draft.answers[draft.step] ?? "" : "";
  const planReady = draft.selectedProgrammes.length > 0 && draft.selectedProgrammes.every((id) => (draft.programmeRationales[id] ?? "").trim().length >= 12);

  return <main className="required-onboarding">
    <header className="onboarding-header">
      <div className="onboarding-brand"><span className="brand-mark">TLC</span><span><strong>OcTAVE orientation</strong><small>{draft.welcomeSeen ? sectionForStep(draft.step) : "Welcome"}</small></span></div>
      <div className="onboarding-header-actions"><span>{draft.welcomeSeen ? `${draft.step + 1} of ${LAST_STEP + 1}` : "Welcome"}</span><div className="onboarding-account-actions"><button type="button" onClick={() => void signOut()}><LogOut size={14} />Sign out</button><button className={`onboarding-restart${restartArmed ? " armed" : ""}`} type="button" disabled={saving} onClick={() => void restartOrientation()}><RotateCcw size={11} />{restartArmed ? "Confirm restart" : "Restart orientation"}</button></div></div>
    </header>
    <div className="onboarding-progress" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>

    <div className="onboarding-page">
      {!draft.welcomeSeen ? <section className="onboarding-welcome-page">
        <div className="welcome-stage" aria-hidden="true"><span className="welcome-orbit welcome-orbit-one" /><span className="welcome-orbit welcome-orbit-two" /><span className="welcome-glow" /><span className="welcome-mark">TLC</span><Sparkles className="welcome-spark welcome-spark-one" size={22} /><Sparkles className="welcome-spark welcome-spark-two" size={16} /></div>
        <p className="eyebrow">Welcome to your OcTAVE placement</p><h1>Welcome, {studentName?.split(" ")[0] || "student"}.</h1><p className="welcome-lead">You are about to begin a guided orientation designed to help you feel grounded, curious and ready to learn with the people you meet.</p>
        <div className="welcome-assurance"><ShieldCheck size={22} /><span><strong>This is an orientation—not a test.</strong><small>Your answers are not graded and do not decide whether you are ready for placement. It is completely acceptable to be unsure or wrong; your understanding is expected to grow.</small></span></div>
      </section> : null}

      {activeQuestion ? <section className="onboarding-question-page"><p className="eyebrow">Before you enter your workspace</p>{draft.step === 0 ? <h1>Start with what you think today.</h1> : null}<span className="onboarding-question-count">Question {draft.step + 1} of 5</span><h2>{activeQuestion.question}</h2><label className="onboarding-text-field"><span>Your current understanding</span><textarea rows={7} maxLength={3000} value={activeAnswer} onChange={(event) => updateAnswer(draft.step, event.target.value)} placeholder="Write in your own words. A short answer is fine." /><small>Saved privately on this device</small></label><button className={`onboarding-unsure${activeAnswer === "I’m not sure yet." ? " selected" : ""}`} type="button" onClick={() => updateAnswer(draft.step, "I’m not sure yet.")}><Check size={15} />I’m not sure yet</button><div className="onboarding-concept-preview"><span>Ideas you may revisit</span>{activeQuestion.concepts.map((concept) => <b key={concept}>{concept}</b>)}</div></section> : null}

      {draft.step === 5 ? <section className="derrick-introduction"><div className="derrick-portrait"><Image src="/cases/derrick-orientation.png" alt="Illustrated portrait of Derrick, a fictional learning case" width={1024} height={1536} priority /><span>Fictional learning case</span></div><div><p className="eyebrow">Thank you, {studentName || "student"}</p><h1>Meet Derrick.</h1><p className="derrick-lead">You have put in the effort to share your starting understanding. Now follow one person’s possible journey through OcTAVE and decide what you would recommend.</p><div className="onboarding-reassurance"><HeartHandshake size={21} /><span><strong>Stay safe, curious and collaborative.</strong><small>Derrick is fictional. His story organises clinical reasoning; it is not a template for every client.</small></span></div><div className="derrick-referral"><span>Referral note</span><p>Derrick is a 45-year-old man diagnosed with schizophrenia and anxiety. He has been referred for job-placement exploration after four years away from work.</p></div></div></section> : null}

      {draft.step === 6 ? <section className="onboarding-case-page"><p className="eyebrow">Derrick · Begin with the person</p><h1>A referral is a starting point—not the final recommendation.</h1><div className="case-story-grid"><article><span>Work history</span><p>Derrick last worked as F&amp;B service crew. He left after about one month because he could not cope with the fast-paced environment.</p></article><article><span>Current routine</span><p>He stays home most of the time, mainly uses his phone, buys meals outside and usually sleeps from 10 pm to 10 am.</p></article><article><span>Environment</span><p>He lives with his 68-year-old mother in Clementi. His younger sister lives separately with her family.</p></article></div><div className="case-thinking-bridge"><Route size={20} /><div><strong>What remains unknown?</strong><p>Derrick’s goals, interests, experience of coping, preferred support and own perspective on returning to work still need exploration.</p></div></div><div className="case-principle"><strong>Clinical reasoning move</strong><p>Do not treat “job placement” as proof that job placement should happen immediately. First understand what Derrick wants and what his current participation shows.</p></div></section> : null}

      {draft.step === 7 ? <section className="onboarding-case-page"><p className="eyebrow">Derrick · Assessment findings</p><h1>Read the observations like a working assessment form.</h1><div className="assessment-document"><header><div><strong>OcTAVE fictional assessment learning extract</strong><span>For student orientation only · not an official clinical record</span></div><ClipboardCheck size={25} /></header><div className="assessment-meta"><span><small>Client</small><strong>Derrick</strong></span><span><small>Referral focus</small><strong>Work exploration</strong></span><span><small>Setting</small><strong>Simulated structured task</strong></span><span><small>Observer</small><strong>Orientation case</strong></span></div><div className="assessment-band">Task set-up and therapist instructions</div><div className="assessment-instructions"><p><strong>Activity:</strong> Follow a written four-step stock-preparation sequence, organise materials and respond to two brief requests for assistance.</p><p><strong>Observe:</strong> initiation, attention, sequencing, error awareness, help-seeking, response to another person and ability to remain engaged.</p></div><div className="assessment-band">Observed performance</div><div className="assessment-form-rows" role="table" aria-label="Derrick fictional assessment findings"><div className="assessment-form-heading" role="row"><span>Domain</span><span>Recorded observation</span><span>Provisional signal</span></div><div role="row"><span><strong>Task cognition</strong><small>Sequence · attention · error awareness</small></span><p>Followed the written sequence, sustained attention and corrected errors without repeated demonstration.</p><b className="strength">Observed strength</b></div><div role="row"><span><strong>Social participation</strong><small>Initiation · help-seeking · coordination</small></span><p>Rarely initiated interaction, gave brief replies and became anxious when expected to coordinate with another person.</p><b className="support">Support need</b></div><div role="row"><span><strong>Routine and participation</strong><small>Structure · attendance · activity pattern</small></span><p>Most days remain home-based and unstructured. Regular participation outside home is not yet established.</p><b className="explore">Explore further</b></div></div><div className="assessment-note"><strong>Therapist observation note</strong><p>Within this fictional task and its demands, cognition did not appear to be the main barrier. Findings must still be integrated with Derrick’s goals, history, environment and performance over time.</p></div></div></section> : null}

      {draft.step === 8 ? <section className="onboarding-case-page empowerment-orientation"><p className="eyebrow">Programme orientation · Empowerment</p><h1>What could “building a routine” look like in practice?</h1><div className="empowerment-intro"><span><Lightbulb size={26} /></span><div><h2>Empowerment uses meaningful participation as the starting point.</h2><p>For a person whose days have become home-based and unstructured, leisure can provide a lower-stakes reason to get up, leave home, make choices, notice strengths and build a repeatable week. The goal is not to keep someone “busy”; it is to support agency and participation.</p></div></div><div className="mock-programme-label"><CalendarDays size={17} /><span><strong>Provisional mock timetable</strong><small>Orientation example only—you can replace this when the actual programme timetable is available.</small></span></div><div className="empowerment-timetable"><table><thead><tr><th>Day and time</th><th>Session</th><th>Example activity and reasoning focus</th></tr></thead><tbody>{empowermentTimetable.map((item) => <tr key={item.day}><td><strong>{item.day}</strong><span><Clock3 size={13} />{item.time}</span></td><td>{item.session}</td><td>{item.activity}</td></tr>)}</tbody></table></div><div className="case-principle"><strong>What a student should observe</strong><p>Attendance, initiation, enjoyment, follow-through, coping with change, interaction with others and whether the routine remains meaningful to Derrick.</p></div></section> : null}

      {draft.step === 9 ? <section className="onboarding-case-page plan-builder-page">
        <p className="eyebrow">Derrick · Your provisional plan</p><h1>Build a plan before seeing the team’s formulation.</h1>
        <p className="plan-builder-instruction">Click a programme to explore its details; click again to collapse. Then drag its heading into Derrick’s potential plan—or use Add. Explain the reasoning for each choice. Transitions depend on clinical judgement, not a fixed criterion.</p>
        <ProgrammePlanner selected={draft.selectedProgrammes} rationales={draft.programmeRationales} onAdd={addProgramme} onRemove={removeProgramme} onRationaleChange={updateRationale} />
        <div className="plan-builder-reminder"><ShieldCheck size={18} /><span><strong>Your plan is not scored.</strong><small>The next page reveals a suggested formulation so you can compare reasoning, not count correct answers.</small></span></div>
      </section> : null}

      {draft.step === 10 ? <section className="onboarding-case-page formulation-page"><p className="eyebrow">Derrick · Compare formulations</p><h1>Now compare your reasoning with one suggested plan.</h1><div className="student-plan-summary"><header><strong>Your submitted plan</strong><span>{draft.selectedProgrammes.length} programme{draft.selectedProgrammes.length === 1 ? "" : "s"}</span></header><div>{draft.selectedProgrammes.map((id) => { const programme = programmeById(id); return <article key={id}><span>{programme.title}</span><p>{draft.programmeRationales[id]}</p></article>})}</div></div><div className="suggested-formulation"><article className="recommend-now"><span>Recommend now</span><h2>Empowerment</h2><p>Derrick’s limited routine and participation make meaningful leisure and graded weekly structure a relevant starting point.</p></article><article className="recommend-now"><span>Recommend now</span><h2>Team Building</h2><p>Observed difficulty initiating, asking for help and coordinating with others makes supported social practice relevant now.</p></article><article><span>Not the current priority</span><h2>CRT</h2><p>Task cognition was adequate for the observed demands. Review only if later evidence identifies a cognitive participation barrier.</p></article><article><span>Not yet</span><h2>Vocational training and job placement</h2><p>First build and observe routine, participation and social coping. Reconsider with Derrick and the team when his goals and current participation support that next step.</p></article></div><div className="formulation-caveat"><strong>Clinical judgement, not a fixed rule</strong><p>Stress management could still be explored if anxiety and coping become clear treatment targets. This formulation belongs to Derrick’s fictional findings at this moment and should change when new evidence emerges.</p></div></section> : null}

      {draft.step === 11 ? <section className="onboarding-centred-page"><span className="onboarding-hero-icon"><BriefcaseBusiness size={29} /></span><p className="eyebrow">A later chapter</p><h1>The Job Placement Officer comes into the story later.</h1><p>For now, what you know is sufficient to begin CPE: stay curious about programme reasoning, observe change over time and discuss your judgement with the team.</p><div className="jpo-teaser"><h2>When job placement becomes relevant, ask the OT and JPO:</h2><ul><li>How do you decide when to begin job-placement exploration?</li><li>What does each professional contribute to job matching and support?</li><li>How are workplace demands and accommodations explored?</li><li>What helps people sustain employment after placement?</li></ul></div><p className="quiet-meta">The answers depend on local practice, the available role and the individual client. Use placement conversations to learn how this works in OcTAVE.</p></section> : null}

      {draft.step === 12 ? <section className="onboarding-centred-page onboarding-finish-page"><span className="onboarding-hero-icon"><Sprout size={30} /></span><p className="eyebrow">Ready to begin</p><h1>Every client’s story will be different.</h1><p>Derrick was one possible journey. Now it is your time to listen, observe and reason collaboratively with the people you meet—supporting each person to shape their own recovery story.</p><label className="onboarding-text-field"><span>One idea I want to carry into CPE <em>optional</em></span><textarea rows={4} maxLength={1600} value={draft.takeaway} onChange={(event) => updatePlan({ ...draft, takeaway: event.target.value })} placeholder="A question, caution or connection you want to remember…" /><small>Saved privately on this device</small></label><div className="onboarding-complete-callout"><BookOpenCheck size={20} /><span><strong>You have enough to start.</strong><small>Enter your workspace next. A short guided tour will show you My Folder, multiple-source upload and EPA Tracker.</small></span></div>{error ? <p className="onboarding-error" role="alert">{error}</p> : null}</section> : null}
    </div>

    <footer className={`onboarding-footer${draft.welcomeSeen ? "" : " welcome-footer"}`}>{!draft.welcomeSeen ? <><span className="welcome-footer-note">Take a breath. There is no score to achieve here.</span><button className="primary-button welcome-begin" type="button" onClick={() => persist({ ...draft, welcomeSeen: true })}>Begin orientation<ArrowRight size={17} /></button></> : <><button className="secondary-button" type="button" disabled={draft.step === 0 || saving} onClick={back}><ArrowLeft size={16} />Back</button><span>{draft.step === 9 && !planReady ? "Choose at least one programme and explain every choice." : "Progress and responses are saved as you go."}</span>{draft.step < LAST_STEP ? <button className="primary-button" type="button" disabled={(draft.step <= 4 && !activeAnswer.trim()) || (draft.step === 9 && !planReady)} onClick={next}>{draft.step === 4 ? "Meet Derrick" : draft.step === 9 ? "Submit my plan" : "Continue"}<ArrowRight size={16} /></button> : <button className="primary-button" type="button" disabled={saving} onClick={() => void finish()}>{saving ? "Opening…" : "Enter my workspace"}<Check size={16} /></button>}</>}</footer>
  </main>;
}
