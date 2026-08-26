"use client";

import {
  ArrowUp, Bookmark, BookmarkCheck, Check, ChevronDown, ChevronLeft, ChevronRight,
  ExternalLink, FolderOpen, Info, MessageCircleQuestion, MessagesSquare, RefreshCw,
  ShieldCheck, SlidersHorizontal, Sparkles, Target, ThumbsUp, Users, X,
} from "lucide-react";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import {
  EVIDENCE_FEEDBACK_STORAGE_KEY, EVIDENCE_INTEREST_STORAGE_KEY,
  inferEvidenceLearningContext, personalisedPreviewCards,
  type EvidenceFeedCard, type EvidenceFeedResponse, type EvidenceFeedback,
  type EvidenceLearningContext, type EvidenceReaction,
} from "@/lib/evidence-feed";
import { scanIdentifiers } from "@/lib/privacy-scan";
import { readWorkspaceProfile } from "@/lib/profile";
import { readConversations, readStudentRecords, writeStudentRecords } from "@/lib/student-workspace";

type FeedFilter = "for-you" | "reviews" | "saved";
type ProfileContext = { team: string; teamLabel: string; roleLabel: string };
type StorySlide = { label: string; title?: string; tone: "hook" | "context" | "caveat" | "details" };

const defaultProfile: ProfileContext = { team: "inpatient", teamLabel: "Your team", roleLabel: "OT learner" };
const defaultLearningContext: EvidenceLearningContext = { topicIds: [], topicLabels: [], folderItems: 0, chatThreads: 0 };

function storySlides(card: EvidenceFeedCard): StorySlide[] {
  return [
    { label: "Clinical question", title: card.title, tone: "hook" },
    { label: "Brief answers", title: card.insight, tone: "context" },
    { label: "Limitations", title: card.limitation, tone: "caveat" },
    { label: "More information", tone: "details" },
  ];
}

function readFeedback(): EvidenceFeedback {
  try {
    const stored = window.localStorage.getItem(EVIDENCE_FEEDBACK_STORAGE_KEY);
    return stored ? JSON.parse(stored) as EvidenceFeedback : {};
  } catch { return {}; }
}

function persistFeedback(feedback: EvidenceFeedback) {
  window.localStorage.setItem(EVIDENCE_FEEDBACK_STORAGE_KEY, JSON.stringify(feedback));
}

function reactionSelected(feedback: EvidenceFeedback, id: string, reaction: EvidenceReaction) {
  return feedback[id]?.includes(reaction) ?? false;
}

export function EvidenceStream() {
  const [cards, setCards] = useState<EvidenceFeedCard[]>([]);
  const [feedback, setFeedback] = useState<EvidenceFeedback>({});
  const [filter, setFilter] = useState<FeedFilter>("for-you");
  const [activeSlides, setActiveSlides] = useState<Record<string, number>>({});
  const [touchStart, setTouchStart] = useState<{ cardId: string; x: number; y: number } | null>(null);
  const [expandedWhy, setExpandedWhy] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Preparing a reviewed feed for your learning context.");
  const [notice, setNotice] = useState("");
  const [mounted, setMounted] = useState(false);
  const [profileContext, setProfileContext] = useState<ProfileContext>(defaultProfile);
  const [learningContext, setLearningContext] = useState<EvidenceLearningContext>(defaultLearningContext);
  const [interestDraft, setInterestDraft] = useState("");
  const [activeInterest, setActiveInterest] = useState("");
  const [interestError, setInterestError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFeedback(readFeedback());
      const savedInterest = window.localStorage.getItem(EVIDENCE_INTEREST_STORAGE_KEY) ?? "";
      setInterestDraft(savedInterest);
      setActiveInterest(savedInterest);
      setMounted(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const profile = readWorkspaceProfile();
      const team = profile?.team ?? "inpatient";
      const teamLabel = profile?.teamLabel ?? (team === "octave" ? "OcTAVE" : "Inpatient");
      const roleLabel = profile?.roleLabel ?? "OT learner";
      const context = inferEvidenceLearningContext(team, readStudentRecords(), readConversations(), activeInterest);

      setProfileContext({ team, teamLabel, roleLabel });
      setLearningContext(context);
      setCards(personalisedPreviewCards(team, context.topicIds));
      setLoading(true);
      setLive(false);
      setStatusMessage(`Showing a reviewed ${teamLabel} preview while live research sync is unavailable.`);

      fetch("/api/evidence-feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ team, role: roleLabel, topics: context.topicIds, interest: activeInterest }),
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) {
            const failure = await response.json().catch(() => null) as { error?: string } | null;
            throw new Error(failure?.error ?? "Live PubMed evidence is unavailable.");
          }
          return response.json() as Promise<EvidenceFeedResponse>;
        })
        .then((result) => {
          if (result.cards.length) setCards(result.cards);
          setLive(result.live);
          setStatusMessage(result.message ?? `Updated from PubMed for ${teamLabel}.`);
          if (activeInterest) setNotice("Fresh PubMed matches were loaded for your current interest.");
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          const message = error instanceof Error ? error.message : "Live PubMed evidence is unavailable.";
          const localHint = window.location.hostname === "localhost" && window.location.port === "3000"
            ? " This port serves the interface only; run npm run dev and open localhost:8788 for live PubMed results."
            : "";
          setStatusMessage(`${message} Showing the existing curated preview.${localHint}`);
          if (activeInterest) setNotice(`Your interest was saved, but no fresh PubMed articles were loaded. The cards below are the existing curated preview.${localHint}`);
        })
        .finally(() => setLoading(false));
    }, 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [mounted, activeInterest]);

  const visibleCards = useMemo(() => {
    if (filter === "saved") return cards.filter((card) => reactionSelected(feedback, card.id, "saved"));
    if (filter === "reviews") return cards.filter((card) => card.strength === "Review");
    return cards;
  }, [cards, feedback, filter]);

  function chooseFilter(nextFilter: FeedFilter) {
    setFilter(nextFilter);
    setActiveSlides({});
    setExpandedWhy(null);
  }

  function moveSlide(card: EvidenceFeedCard, direction: -1 | 1) {
    const lastSlide = storySlides(card).length - 1;
    setActiveSlides((current) => ({ ...current, [card.id]: Math.min(lastSlide, Math.max(0, (current[card.id] ?? 0) + direction)) }));
    setExpandedWhy(null);
  }

  function saveInterest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = interestDraft.trim().slice(0, 240);
    if (scanIdentifiers(value).findings.length) {
      setInterestError("Keep this general and remove patient names, dates, contact details or other identifying information.");
      return;
    }
    window.localStorage.setItem(EVIDENCE_INTEREST_STORAGE_KEY, value);
    setInterestDraft(value);
    setActiveInterest(value);
    setInterestError("");
    setNotice(value ? "Refreshing PubMed suggestions for your current interest…" : "Your current interest was cleared; team and learning signals still shape the feed.");
  }

  function clearInterest() {
    window.localStorage.removeItem(EVIDENCE_INTEREST_STORAGE_KEY);
    setInterestDraft(""); setActiveInterest(""); setInterestError("");
    setNotice("Current interest cleared. Your team, Folder and Chat signals still shape the feed.");
  }

  function toggleReaction(card: EvidenceFeedCard, reaction: EvidenceReaction) {
    const current = feedback[card.id] ?? [];
    const selected = current.includes(reaction);
    const next: EvidenceFeedback = { ...feedback, [card.id]: selected ? current.filter((item) => item !== reaction) : [...current, reaction] };
    setFeedback(next);
    persistFeedback(next);
    if (reaction === "saved" && !selected) {
      const records = readStudentRecords();
      if (!records.some((record) => record.externalUrl === card.url)) {
        const now = new Date().toISOString();
        writeStudentRecords([...records, {
          id: crypto.randomUUID(), kind: "article", title: card.title,
          body: `${card.insight}\n\nLimitation: ${card.limitation}\n\nMy next question: ${card.prompt}`,
          state: "expressed", createdAt: now, updatedAt: now, externalUrl: card.url,
          nodeIds: ["scientific-reasoning"],
        }]);
      }
      setNotice("Saved to Articles in your Folder. It will not enter your Mindmap until you explain what it means.");
    }
    if (reaction === "discuss" && !selected) setNotice("Marked for discussion. Open Chat when you are ready to work through the question.");
  }

  return (
    <section className="evidence-stream" aria-labelledby="evidence-stream-title">
      <header className="evidence-stream-hero">
        <div>
          <p className="eyebrow"><Sparkles size={13} />Evidence stream</p>
          <h1 id="evidence-stream-title">A little evidence, often.</h1>
          <p>Research selected around your team, your learning trail and what matters to you now. Read the claim, keep the limitation, then choose what deserves attention.</p>
        </div>
        <div className="daily-brief" aria-label="Today’s evidence brief"><span><strong>{visibleCards.length}</strong><small>cards today</small></span><i /><span><strong>~20s</strong><small>each</small></span></div>
      </header>

      <section className="evidence-personalisation" aria-labelledby="evidence-personalisation-title">
        <div className="evidence-personalisation-copy">
          <p className="eyebrow"><Target size={13} />Your evidence lens</p>
          <h2 id="evidence-personalisation-title">Built around {profileContext.teamLabel}</h2>
          <p>Team priorities set the foundation. Recent themes in Folder and Chat quietly tune what rises next.</p>
          <div className="evidence-context-sources">
            <span><Users size={14} /><strong>{profileContext.teamLabel}</strong><small>team context</small></span>
            <span><FolderOpen size={14} /><strong>{learningContext.folderItems}</strong><small>My Folder items</small></span>
            <span><MessagesSquare size={14} /><strong>{learningContext.chatThreads}</strong><small>Chat threads</small></span>
          </div>
          <div className="evidence-topic-chips" aria-label="Current evidence priorities">{learningContext.topicLabels.map((topic) => <span key={topic}>{topic}</span>)}</div>
        </div>
        <form className="evidence-interest-form" onSubmit={saveInterest}>
          <label htmlFor="evidence-current-interest">What are you curious about right now?</label>
          <textarea id="evidence-current-interest" value={interestDraft} maxLength={240} rows={3} onChange={(event) => { setInterestDraft(event.target.value); setInterestError(""); }} placeholder={profileContext.team === "octave" ? "e.g. Supporting job retention when routines are still fragile" : "e.g. Grading activity when motivation is fluctuating"} />
          <div className="evidence-interest-meta"><span>{interestDraft.length}/240</span>{interestError ? <strong role="alert">{interestError}</strong> : null}</div>
          <div className="evidence-interest-actions"><button type="submit">Update my feed</button>{activeInterest ? <button type="button" className="quiet" onClick={clearInterest}><X size={13} />Clear</button> : null}</div>
          <p className="evidence-privacy-note"><ShieldCheck size={15} /><span>Folder and Chat are analysed on this device. Only broad topic tags—and this interest after a privacy check—go to research search.</span></p>
        </form>
      </section>

      <div className={`evidence-sync-status${live ? " live" : ""}`} role="status"><span className="evidence-sync-icon">{loading ? <RefreshCw className="spinning" size={15} /> : live ? <Check size={15} /> : <Info size={15} />}</span><span><strong>{loading ? "Checking evidence source" : live ? "PubMed connected" : "Curated preview"}</strong><small>{statusMessage}</small></span></div>

      <div className="evidence-feed-tools">
        <div className="evidence-filter-tabs" role="tablist" aria-label="Filter evidence stream">
          <button className={filter === "for-you" ? "selected" : ""} onClick={() => chooseFilter("for-you")} role="tab" aria-selected={filter === "for-you"}>For you</button>
          <button className={filter === "reviews" ? "selected" : ""} onClick={() => chooseFilter("reviews")} role="tab" aria-selected={filter === "reviews"}>Reviews</button>
          <button className={filter === "saved" ? "selected" : ""} onClick={() => chooseFilter("saved")} role="tab" aria-selected={filter === "saved"}>Saved</button>
        </div>
        <span><SlidersHorizontal size={14} />{profileContext.teamLabel} · {learningContext.topicLabels[0] ?? profileContext.roleLabel} · Human studies</span>
      </div>

      {notice ? <div className="evidence-feed-notice" role="status"><Check size={15} /><span>{notice}</span><button type="button" onClick={() => setNotice("")}>Dismiss</button></div> : null}

      {visibleCards.length ? <section className="evidence-story-feed" aria-label="Evidence stories">
        {visibleCards.map((card, cardIndex) => {
          const slides = storySlides(card);
          const slideIndex = Math.min(activeSlides[card.id] ?? 0, slides.length - 1);
          const slide = slides[slideIndex];
          const saved = reactionSelected(feedback, card.id, "saved");
          const whyOpen = expandedWhy === card.id;
          const matchedTopic = learningContext.topicLabels[learningContext.topicIds.findIndex((id) => card.topicIds.includes(id))];
          return <article
            className={`evidence-story-post story-${slide.tone}`} key={card.id} tabIndex={0}
            aria-label={`Article ${cardIndex + 1} of ${visibleCards.length}: ${card.title}`}
            onKeyDown={(event) => { if (event.key === "ArrowLeft") moveSlide(card, -1); if (event.key === "ArrowRight") moveSlide(card, 1); }}
            onTouchStart={(event) => setTouchStart({ cardId: card.id, x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY })}
            onTouchEnd={(event) => {
              if (!touchStart || touchStart.cardId !== card.id) return;
              const xDistance = event.changedTouches[0].clientX - touchStart.x;
              const yDistance = event.changedTouches[0].clientY - touchStart.y;
              if (Math.abs(xDistance) > 42 && Math.abs(xDistance) > Math.abs(yDistance)) moveSlide(card, xDistance < 0 ? 1 : -1);
              setTouchStart(null);
            }}
          >
            <header className="evidence-story-header">
              <span>{String(cardIndex + 1).padStart(2, "0")} / {String(visibleCards.length).padStart(2, "0")}</span>
              <div className="evidence-story-progress" aria-label={`Slide ${slideIndex + 1} of ${slides.length}`}>{slides.map((item, index) => <button key={item.label} type="button" className={index <= slideIndex ? "reached" : ""} onClick={() => setActiveSlides((current) => ({ ...current, [card.id]: index }))} aria-label={`Open ${item.label}`}><i /></button>)}</div>
              <small>{card.strength}</small>
            </header>
            <div className="evidence-story-stage" key={`${card.id}-${slideIndex}`}>
              <p>{slide.label}</p>
              {slide.title ? <h2>{slide.title}</h2> : <div className="evidence-more-information"><span><small>Study type</small><strong>{card.studyType}</strong></span><span><small>Setting</small><strong>{card.setting}</strong></span><span><small>Published</small><strong>{card.journal} · {card.year}</strong></span><span><small>Authors</small><strong>{card.authors}</strong></span></div>}
            </div>
            <div className="evidence-story-nav"><button type="button" onClick={() => moveSlide(card, -1)} disabled={slideIndex === 0} aria-label="Previous slide"><ChevronLeft size={20} /></button><span>{slideIndex + 1} / {slides.length}</span><button type="button" onClick={() => moveSlide(card, 1)} disabled={slideIndex === slides.length - 1} aria-label="Next slide"><ChevronRight size={20} /></button></div>
            <footer className="evidence-story-footer">
              <div className="evidence-story-source"><strong>{card.authors}</strong><span>{card.journal} · {card.year}</span></div>
              <a href={card.url} target="_blank" rel="noopener noreferrer">Read article<ExternalLink size={14} /></a>
              <div className="evidence-story-actions" aria-label={`Respond to ${card.title}`}><button className={reactionSelected(feedback, card.id, "useful") ? "selected" : ""} onClick={() => toggleReaction(card, "useful")} aria-label="Useful"><ThumbsUp size={16} /></button><button className={saved ? "selected" : ""} onClick={() => toggleReaction(card, "saved")} aria-label="Save">{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}</button><button className={reactionSelected(feedback, card.id, "discuss") ? "selected" : ""} onClick={() => toggleReaction(card, "discuss")} aria-label="Discuss"><MessageCircleQuestion size={16} /></button></div>
              <button className="evidence-why-toggle" type="button" onClick={() => setExpandedWhy(whyOpen ? null : card.id)} aria-expanded={whyOpen}>Why this is in my feed<ChevronDown className={whyOpen ? "open" : ""} size={15} /></button>
              {whyOpen ? <p className="evidence-why-copy">{card.why}{matchedTopic ? ` It matches your ${matchedTopic.toLowerCase()} learning signal.` : ""} Personalisation uses broad learning themes—never patient information.</p> : null}
            </footer>
            <div className="evidence-next-story">{cardIndex < visibleCards.length - 1 ? <><ArrowUp size={14} />Swipe up for the next article</> : "You’re caught up for today"}</div>
          </article>;
        })}
      </section> : <div className="evidence-feed-empty"><Bookmark size={22} /><h2>No saved evidence yet</h2><p>Save a card from “For you” and it will stay here for reflection or supervision.</p></div>}

      <footer className="evidence-stream-boundary"><Info size={16} /><p><strong>Learning, not clinical direction.</strong> Cards summarise research for reflection. Check the paper, local guidance and supervision before changing practice.</p></footer>
    </section>
  );
}
