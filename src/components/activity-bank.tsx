"use client";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CirclePlay,
  Clock3,
  ExternalLink,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  type ActivityIdea,
  activityCategories,
  activityIdeas,
  activityIntents,
} from "@/lib/case-workspace";

type ContributionDraft = {
  title: string;
  contributorRole: string;
  intent: string;
  usefulWhen: string;
  observes: string;
  clinicalCheck: string;
  videoLabel: string;
  videoUrl: string;
};

type PendingContribution = ContributionDraft & {
  id: string;
  submittedAt: string;
  status: "Pending review";
};

const CONTRIBUTIONS_KEY = "ot-activity-contributions-v1";
const emptyContribution: ContributionDraft = {
  title: "",
  contributorRole: "Student",
  intent: "Engagement",
  usefulWhen: "",
  observes: "",
  clinicalCheck: "",
  videoLabel: "",
  videoUrl: "",
};

function isSpecificYouTubeUrl(url: string) {
  if (!url || url.includes("/results")) return false;
  return /^https?:\/\/(www\.)?(youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)[A-Za-z0-9_-]+/.test(url);
}

function IdeaRow({ idea, number }: { idea: ActivityIdea; number: number }) {
  return (
    <article className="activity-idea-row">
      <span className="activity-idea-number">{String(number).padStart(2, "0")}</span>
      <div className="activity-idea-content">
        <div className="activity-idea-heading">
          <div>
            <h3>{idea.title}</h3>
            <p>{idea.usefulWhen}</p>
          </div>
          <div className="activity-tags">{idea.intents.map((item) => <span key={item}>{item}</span>)}</div>
        </div>
        <div className="activity-detail-grid">
          <div><strong>Can help observe</strong><ul>{idea.observes.map((item) => <li key={item}>{item}</li>)}</ul></div>
          <div><strong>Clinical check</strong><p>{idea.clinicalCheck}</p></div>
        </div>
        {idea.videos.length > 0 ? (
          <div className="activity-videos">
            <strong><CirclePlay size={15} aria-hidden="true" />Video example</strong>
            {idea.videos.map((video) => (
              <a href={video.url} target="_blank" rel="noopener noreferrer" key={video.url}>
                <span>{video.label}</span><ExternalLink size={14} aria-hidden="true" />
              </a>
            ))}
            <small>External example for clinician review, not a clinical endorsement.</small>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function ActivityBank() {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showContribution, setShowContribution] = useState(false);
  const [formStep, setFormStep] = useState<1 | 2>(1);
  const [draft, setDraft] = useState<ContributionDraft>(emptyContribution);
  const [pending, setPending] = useState<PendingContribution[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(CONTRIBUTIONS_KEY);
        if (stored) setPending(JSON.parse(stored) as PendingContribution[]);
      } catch {
        // Contributions can still be drafted when browser storage is unavailable.
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (hydrated) window.localStorage.setItem(CONTRIBUTIONS_KEY, JSON.stringify(pending));
  }, [hydrated, pending]);

  const filteredCategories = useMemo(() => {
    const cleanQuery = query.trim().toLowerCase();
    if (!cleanQuery) return activityCategories;
    return activityCategories.filter((category) => {
      const ideas = category.ideaIds.map((id) => activityIdeas.find((idea) => idea.id === id));
      return [category.title, category.summary, category.clinicalLens, ...ideas.map((idea) => idea?.title ?? "")]
        .join(" ").toLowerCase().includes(cleanQuery);
    });
  }, [query]);

  const selectedCategory = activityCategories.find((category) => category.id === selectedCategoryId);
  const selectedIdeas = selectedCategory
    ? selectedCategory.ideaIds.map((id) => activityIdeas.find((idea) => idea.id === id)).filter((idea): idea is ActivityIdea => Boolean(idea))
    : [];
  const canContinue = Boolean(draft.title.trim() && draft.intent && draft.usefulWhen.trim());
  const canSubmit = Boolean(draft.observes.trim() && draft.clinicalCheck.trim() && draft.videoLabel.trim() && isSpecificYouTubeUrl(draft.videoUrl.trim()));

  function updateDraft(field: keyof ContributionDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function openContribution() {
    setDraft(emptyContribution);
    setFormStep(1);
    setShowContribution(true);
  }

  function submitContribution(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    setPending((current) => [{ ...draft, id: crypto.randomUUID(), submittedAt: new Date().toISOString(), status: "Pending review" }, ...current]);
    setShowContribution(false);
    setDraft(emptyContribution);
    setFormStep(1);
  }

  return (
    <section className="activity-bank category-bank">
      {!selectedCategory ? (
        <>
          <div className="page-heading split-heading activity-heading">
            <div>
              <p className="eyebrow">Activity bank</p>
              <h1>Choose the kind of participation.</h1>
              <p className="activity-intro">Open one category, then compare a small set of adaptable ideas.</p>
            </div>
            <button className="primary-button" type="button" onClick={openContribution}><Plus size={17} />Contribute</button>
          </div>
          <div className="activity-guardrail"><ShieldCheck size={18} aria-hidden="true" /><span>Use only non-patient information. Every contribution is reviewed before joining the approved bank.</span></div>
          <label className="search-field category-search">
            <Search size={17} aria-hidden="true" />
            <span className="sr-only">Search activity categories</span>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search categories or activities" />
          </label>
          <div className="activity-category-grid">
            {filteredCategories.map((category) => (
              <button className={`activity-category-card ${category.accent}`} type="button" key={category.id} onClick={() => setSelectedCategoryId(category.id)}>
                <span className="category-image"><Image src={category.image} alt="" width={800} height={520} /></span>
                <span className="category-card-copy">
                  <small>{category.ideaIds.length} ideas</small>
                  <strong>{category.title}</strong>
                  <span>{category.summary}</span>
                  <i>Open category<ArrowRight size={15} /></i>
                </span>
              </button>
            ))}
          </div>
          {filteredCategories.length === 0 ? <div className="case-empty compact"><h2>No close match</h2><p>Try a broader clinical term or clear the search.</p><button className="secondary-button" type="button" onClick={() => setQuery("")}>Clear search</button></div> : null}
        </>
      ) : (
        <>
          <button className="text-button category-back" type="button" onClick={() => setSelectedCategoryId(null)}><ArrowLeft size={16} />All categories</button>
          <header className={`activity-category-hero ${selectedCategory.accent}`}>
            <Image src={selectedCategory.image} alt="" width={800} height={520} priority />
            <div>
              <p className="eyebrow">Activity category</p>
              <h1>{selectedCategory.title}</h1>
              <p>{selectedCategory.summary}</p>
              <span>{selectedIdeas.length} adaptable ideas</span>
            </div>
          </header>
          <div className="category-clinical-lens"><ShieldCheck size={18} /><div><strong>Clinical lens</strong><p>{selectedCategory.clinicalLens}</p></div></div>
          <section className="category-ideas" aria-label={`${selectedCategory.title} ideas`}>
            {selectedIdeas.map((idea, index) => <IdeaRow idea={idea} number={index + 1} key={idea.id} />)}
          </section>
          <div className="category-contribute-line"><span>Have a suitable activity for this category?</span><button className="secondary-button" type="button" onClick={openContribution}><Plus size={16} />Contribute an idea</button></div>
        </>
      )}

      {pending.length > 0 ? (
        <section className="pending-contributions" aria-labelledby="pending-title">
          <div className="section-heading-line"><div><h2 id="pending-title">My contributions</h2><p>Saved on this device for Education Lead review.</p></div><span>{pending.length} pending</span></div>
          <div className="pending-contribution-list">
            {pending.map((item) => (
              <article key={item.id}>
                <span><Clock3 size={13} />{item.status}</span><strong>{item.title}</strong><small>{item.intent} - {item.contributorRole}</small>
                <button className="withdraw-contribution" type="button" onClick={() => setPending((current) => current.filter((entry) => entry.id !== item.id))} aria-label={`Withdraw ${item.title}`} title="Withdraw contribution"><Trash2 size={15} /></button>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {showContribution ? (
        <div className="contribution-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowContribution(false); }}>
          <form className="contribution-dialog" role="dialog" aria-modal="true" aria-labelledby="contribution-title" onSubmit={submitContribution}>
            <div className="contribution-topline"><div><p className="eyebrow">Community contribution</p><h2 id="contribution-title">Suggest an activity</h2></div><button className="dialog-close" type="button" onClick={() => setShowContribution(false)} aria-label="Close contribution form" title="Close"><X size={18} /></button></div>
            <div className="contribution-progress" aria-label={`Step ${formStep} of 2`}><span className={formStep >= 1 ? "active" : ""}>Activity and intent</span><i /><span className={formStep >= 2 ? "active" : ""}>Clinical check and source</span></div>
            {formStep === 1 ? (
              <div className="contribution-fields">
                <label><span>Activity title</span><input value={draft.title} onChange={(event) => updateDraft("title", event.target.value)} placeholder="e.g. Collaborative playlist" required /></label>
                <div className="contribution-field-row">
                  <label><span>Contributing as</span><select value={draft.contributorRole} onChange={(event) => updateDraft("contributorRole", event.target.value)}><option>Student</option><option>Clinical supervisor</option><option>Clinical educator</option><option>Education lead</option></select></label>
                  <label><span>Primary clinical intent</span><select value={draft.intent} onChange={(event) => updateDraft("intent", event.target.value)}>{activityIntents.map((item) => <option key={item}>{item}</option>)}</select></label>
                </div>
                <label><span>When might this be useful?</span><textarea value={draft.usefulWhen} onChange={(event) => updateDraft("usefulWhen", event.target.value)} placeholder="Describe the observed need or learning purpose without patient information." required /></label>
                <div className="contribution-actions"><button className="primary-button" type="button" disabled={!canContinue} onClick={() => setFormStep(2)}>Continue<ArrowRight size={16} /></button></div>
              </div>
            ) : (
              <div className="contribution-fields">
                <label><span>What could it help observe?</span><textarea value={draft.observes} onChange={(event) => updateDraft("observes", event.target.value)} placeholder="e.g. initiation, turn-taking, attention" required /></label>
                <label><span>Clinical checks or precautions</span><textarea value={draft.clinicalCheck} onChange={(event) => updateDraft("clinicalCheck", event.target.value)} placeholder="State risk, grading, dignity or environmental considerations." required /></label>
                <label><span>Specific video title</span><input value={draft.videoLabel} onChange={(event) => updateDraft("videoLabel", event.target.value)} placeholder="Name the exact video" required /></label>
                <label><span>Specific YouTube URL</span><input type="url" value={draft.videoUrl} onChange={(event) => updateDraft("videoUrl", event.target.value)} placeholder="https://www.youtube.com/watch?v=..." required />{draft.videoUrl && !isSpecificYouTubeUrl(draft.videoUrl) ? <small>Use a direct video URL, not a search-results page.</small> : null}</label>
                <div className="contribution-actions split-actions"><button className="text-button" type="button" onClick={() => setFormStep(1)}><ArrowLeft size={16} />Back</button><button className="primary-button" type="submit" disabled={!canSubmit}>Submit for review<CheckCircle2 size={16} /></button></div>
              </div>
            )}
          </form>
        </div>
      ) : null}
    </section>
  );
}
