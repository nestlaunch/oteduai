"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Clipboard, Compass, LockKeyhole, Save, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { accountApi, type Placement } from "@/lib/account-api";
import type { LearningModule } from "@/lib/learning";
import { orientationProgrammes, readOnboardingDraft, type OnboardingDraft } from "@/lib/onboarding";

const reflectionQuestions = [
  "Looking back at your starting answers, what would you now keep, add or question—and why?",
  "Would you keep or change your recommendation for Derrick? Connect your reasoning to his assessment findings and the purpose of the programmes.",
  "What remains uncertain, and what would you like to explore with your OT, clinical educator or JPO?",
];
const chapters = ["Your starting answers", "Derrick’s journey", "Your thinking now"];
type RevisitDraft = { answers: string[]; savedAt?: string; sharedAt?: string };
const emptyRevisit = (): RevisitDraft => ({ answers: reflectionQuestions.map(() => "") });

export function LearningCheck({ module }: { module: LearningModule }) {
  const [original, setOriginal] = useState<OnboardingDraft | null>(null);
  const [review, setReview] = useState<RevisitDraft>(emptyRevisit);
  const [storageKey, setStorageKey] = useState("");
  const [ready, setReady] = useState(false);
  const [chapter, setChapter] = useState(0);
  const [preview, setPreview] = useState(false);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void accountApi.profile("student").then((result) => {
      if (cancelled) return;
      const saved = readOnboardingDraft(window.localStorage, result.user.id);
      setOriginal(saved);
      // Keep each completed orientation's later reflections separate and account-scoped.
      const key = `tlc-orientation-revisit-v1:${result.user.id}:${saved?.completedAt ?? "unavailable"}`;
      setStorageKey(key);
      try {
        const stored = JSON.parse(window.localStorage.getItem(key) ?? "null");
        if (stored && Array.isArray(stored.answers)) setReview({
          answers: reflectionQuestions.map((_, i) => typeof stored.answers[i] === "string" ? stored.answers[i] : ""),
          savedAt: typeof stored.savedAt === "string" ? stored.savedAt : undefined,
          sharedAt: typeof stored.sharedAt === "string" ? stored.sharedAt : undefined,
        });
      } catch { /* A malformed revisit never replaces the original orientation. */ }
      setReady(true);
    }).catch(() => { if (!cancelled) { setError("Your orientation could not be loaded. Please refresh or sign in again."); setReady(true); } });
    void accountApi.placements("student").then((result) => {
      if (!cancelled) setPlacement(result.placements.find((item) => item.status === "active") ?? null);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  function save(next: RevisitDraft) {
    setReview(next);
    setNotice("");
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setError("");
    } catch { setError("This device could not save your reflection. Keep this page open and copy your note before leaving."); }
  }

  function changeAnswer(index: number, value: string) {
    save({ answers: review.answers.map((answer, i) => i === index ? value : answer), savedAt: new Date().toISOString() });
    setPreview(false);
  }

  const baselinePrompts = module.applicationPrompts.slice(0, 5);
  const chosenProgrammes = original?.selectedProgrammes.map((id) => orientationProgrammes.find((programme) => programme.id === id)!) ?? [];
  const canReview = review.answers.every((answer) => answer.trim());
  // Keep every rationale within the existing sharing API's per-answer limit.
  const planResponses = Array.from({ length: Math.ceil(chosenProgrammes.length / 2) }, (_, index) => ({
    question: `My original provisional plan for Derrick · part ${index + 1}`,
    answer: chosenProgrammes.slice(index * 2, index * 2 + 2).map((programme) => `${programme.title}: ${original?.programmeRationales[programme.id] || "No rationale saved."}`).join("\n\n"),
  }));
  const packageData = {
    title: "Revisiting my OcTAVE orientation",
    statement: "My original starting point alongside my later reflections. This is ungraded and is not evidence of competence or readiness.",
    responses: [
      ...baselinePrompts.map((prompt, i) => ({ question: prompt.question, answer: original?.answers[i]?.trim() || "No response saved on this device." })),
      ...planResponses,
      ...(original?.takeaway.trim() ? [{ question: "My original takeaway for CPE", answer: original.takeaway.trim() }] : []),
    ],
    organisingResponses: reflectionQuestions.map((question, i) => ({ question, answer: review.answers[i].trim() })),
    aiUseNote: "No AI was used to generate, classify, grade or rewrite this revisit. The app displays my saved orientation and my own new reflections with headings only.",
  };
  const noteText = [packageData.title, packageData.statement, "", "MY ORIGINAL ORIENTATION", ...packageData.responses.flatMap((entry) => [entry.question, entry.answer, ""]), "MY THINKING NOW", ...packageData.organisingResponses.flatMap((entry) => [entry.question, entry.answer, ""]), packageData.aiUseNote].join("\n");

  async function copyNote() {
    try { await navigator.clipboard.writeText(noteText); setNotice("Copied your original responses and new reflections."); }
    catch { setError("The note could not be copied. You can select and copy it from the preview."); }
  }

  async function shareNote() {
    if (!placement || !preview || !canReview || sharing) return;
    setSharing(true);
    try {
      await accountApi.shareOrientation(packageData);
      save({ ...review, sharedAt: new Date().toISOString() });
      setNotice(`Shared the reviewed note with ${placement.educator_name}.`);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Your note could not be shared."); }
    finally { setSharing(false); }
  }

  if (!ready) return <div className="orientation-revisit" role="status">Loading your completed orientation…</div>;
  if (!original?.completedAt) return <article className="orientation-revisit">
    <Link className="text-button" href="/learn"><ArrowLeft size={16} />Back to Application</Link>
    <h1>{original ? "Finish your orientation first." : "Your original orientation isn’t on this device."}</h1>
    <p>{original ? "Once you complete the orientation, your answers and Derrick plan will be available here to revisit." : "Responses are saved in the browser where you completed the orientation. Use that browser to revisit your original work. Nothing has been reset or replaced."}</p>
    <Link className="primary-button" href="/onboarding">{original ? "Continue orientation" : "Open orientation"}<ArrowRight size={16} /></Link>
    {error ? <p role="alert">{error}</p> : null}
  </article>;

  return <article className="orientation-revisit">
    <Link className="text-button" href="/learn"><ArrowLeft size={16} />Back to Application</Link>
    <header className="revisit-heading"><p className="eyebrow">Return to your starting point</p><h1>Revisit your OcTAVE orientation.</h1><p>You have already begun this story. Reconnect with your original answers and Derrick’s case, then notice what you would keep, change or explore now.</p></header>
    <div className="revisit-boundary"><LockKeyhole size={20} /><span><strong>Your earlier work stays unchanged.</strong><span>New reflections are saved separately on this device. This is not a test, and nothing is shared unless you choose to share a reviewed note.</span></span></div>
    <nav className="revisit-chapters" aria-label="Orientation revisit chapters">{chapters.map((label, i) => <button type="button" key={label} aria-current={chapter === i ? "step" : undefined} onClick={() => setChapter(i)}><span>{i + 1}</span>{label}</button>)}</nav>

    {chapter === 0 ? <section aria-label="Your original orientation answers" className="revisit-chapter">
      <h2>What you thought at the beginning.</h2><p>These are your own responses from the orientation—not new questions to complete.</p>
      {baselinePrompts.map((prompt, i) => <details className="revisit-answer" key={prompt.question} open={i === 0 ? true : undefined}><summary>{i + 1}. {prompt.question}</summary><p>{original.answers[i] || "No response saved on this device."}</p></details>)}
      <button className="primary-button" type="button" onClick={() => setChapter(1)}>Revisit Derrick’s journey<ArrowRight size={16} /></button>
    </section> : null}

    {chapter === 1 ? <section aria-label="Revisit Derrick’s journey" className="revisit-chapter">
      <div className="revisit-derrick"><Image src="/cases/derrick-orientation.png" alt="Derrick, a fictional orientation case" width={160} height={190} /><div><p className="eyebrow">Fictional learning case</p><h2>Remember Derrick?</h2><p>Four years away from work, a largely home-based routine and a referral for job-placement exploration. The referral began the conversation; it did not determine the recommendation.</p></div></div>
      <div className="revisit-findings"><h3>Revisit the assessment findings</h3><ul><li><strong>Task cognition:</strong> followed a written sequence, sustained attention and corrected errors.</li><li><strong>Social participation:</strong> rarely initiated interaction and became anxious when coordinating with another person.</li><li><strong>Routine:</strong> regular participation outside home was not yet established.</li></ul><p>Fictional observations from the orientation—not an official clinical record or transition criteria.</p></div>
      <h3>Your original recommendation</h3>
      {chosenProgrammes.length ? chosenProgrammes.map((programme) => <article className="revisit-original-plan" key={programme.id}><h4>{programme.title}</h4><p>{original.programmeRationales[programme.id] || "No rationale saved."}</p></article>) : <p>No programme choices were saved on this device.</p>}
      <details className="revisit-answer"><summary>Recall the suggested formulation from orientation</summary><div><p>Empowerment and Team Building were suggested to support routine and social participation. CRT was not the current priority because cognition was adequate for the observed task demands.</p><p>Vocational training and job placement were later possibilities to reconsider with Derrick and the team. There were no fixed transition criteria; clinical judgement and changing evidence mattered.</p><p>The JPO section was an invitation to learn from the OT and JPO when job-placement exploration becomes relevant.</p></div></details>
      <p className="revisit-story-reminder">Every client’s story will be different. Revisit the reasoning—not a pathway to copy.</p>
      <button className="primary-button" type="button" onClick={() => setChapter(2)}>Reflect on my thinking now<ArrowRight size={16} /></button>
    </section> : null}

    {chapter === 2 ? <section aria-label="Your thinking now" className="revisit-chapter">
      <h2>What would you say now?</h2><p>You can keep an earlier view, add nuance or say that you are still unsure. Use de-identified reflections only.</p>
      {original.takeaway ? <blockquote className="revisit-takeaway"><strong>Your original CPE takeaway</strong><p>{original.takeaway}</p></blockquote> : null}
      <div className="revisit-reflections">{reflectionQuestions.map((question, i) => <label key={question}><span>{question}</span><textarea rows={4} maxLength={1800} value={review.answers[i]} onChange={(event) => changeAnswer(i, event.target.value)} placeholder="Write in your own words. It is okay to still be unsure." /></label>)}</div>
      <p className="revisit-save-status"><Save size={15} />{review.savedAt ? "New reflections saved separately on this device." : "Your reflections will save as you write."}</p>
      <button className="primary-button" type="button" disabled={!canReview} onClick={() => setPreview(true)}><Clipboard size={16} />Review my note</button>
      {preview ? <section className="revisit-note-preview" aria-label="Orientation revisit note preview"><h3>Review before sharing</h3><pre>{noteText}</pre><p>{placement ? `Only this note will be shared with ${placement.educator_name}. Sharing updates your previously shared orientation note, if any.` : "Connect to a clinical educator in EPA Tracker if you want to share this note. It stays private until you choose to share."}</p><div className="button-row"><button className="secondary-button" type="button" onClick={() => void copyNote()}><Clipboard size={15} />Copy note</button><button className="primary-button" type="button" disabled={!placement || sharing} onClick={() => void shareNote()}><Send size={15} />{sharing ? "Sharing…" : "Share with CE"}</button></div>{review.sharedAt ? <p><Check size={15} />Last shared {new Date(review.sharedAt).toLocaleString("en-SG")}</p> : null}</section> : null}
    </section> : null}

    <footer className="revisit-footer"><Compass size={17} /><span>Return anytime. Revisiting does not restart orientation or lock your workspace.</span></footer>
    {notice ? <p role="status">{notice}</p> : null}{error ? <p className="form-error" role="alert">{error}</p> : null}
  </article>;
}
