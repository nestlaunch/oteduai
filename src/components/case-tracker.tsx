"use client";

import {
  Award,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { epaDefinitions } from "@/lib/case-workspace";
import { accountApi, type Placement, type ServerEpaRow } from "@/lib/account-api";
import { findPossibleIdentifiers, IdentifierFinding } from "@/lib/identifier-check";
import { readWorkspaceProfile, type CpeBlock } from "@/lib/profile";
import { exportEpaPdf } from "@/lib/epa-pdf";

type CaseStatus = "draft" | "saved";
type CaseCategory = "routine" | "non-routine" | "not-set";
type EntrustmentLevel = "" | "L1" | "L2a" | "L2b" | "L3a" | "L3b";
type EpaReview = {
  studentLevel: EntrustmentLevel;
  ceLevel: EntrustmentLevel;
  studentFeedback: string;
  ceFeedback: string;
  assessmentMethods: string[];
  methodRatings: Record<string, EntrustmentLevel>;
};

type LearningCase = {
  id: string;
  code: string;
  status: CaseStatus;
  cpeBlock: CpeBlock;
  occurredOn: string;
  caseCategory: CaseCategory;
  note: string;
  epaIds: string[];
  epaReviews: Record<string, EpaReview>;
  updatedAt: string;
  privacyAcknowledgedAt?: string;
  ceSignatureData?: string;
  ceSignedAt?: string;
  educatorName?: string;
  wasShared?: boolean;
  responses?: Record<string, string>;
};

const storageKey = "ot-learning-cases-v1";

function caseCode() {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return `CASE-${values[0].toString(36).slice(0, 4).toUpperCase().padStart(4, "0")}`;
}

function today() {
  const value = new Date();
  const localValue = new Date(value.getTime() - value.getTimezoneOffset() * 60_000);
  return localValue.toISOString().slice(0, 10);
}

function normaliseCase(record: Partial<LearningCase> & { id: string; code: string }): LearningCase {
  const epaReviews = Object.fromEntries(Object.entries(record.epaReviews ?? {}).map(([epaId, review]) => {
    const methodRatings = review.methodRatings ?? Object.fromEntries(
      (review.assessmentMethods ?? []).map((method) => [method, review.studentLevel ?? ""]),
    );
    return [epaId, { ...review, methodRatings }];
  }));
  return {
    id: record.id,
    code: record.code,
    status: record.status === "saved" || (record.status as string) === "submitted" ? "saved" : "draft",
    cpeBlock: record.cpeBlock ?? "CPE 2",
    occurredOn: record.occurredOn ?? today(),
    caseCategory: record.caseCategory ?? "not-set",
    note: record.note ?? "",
    epaIds: record.epaIds ?? [],
    epaReviews,
    responses: record.responses,
    updatedAt: record.updatedAt ?? new Date().toISOString(),
    privacyAcknowledgedAt: record.privacyAcknowledgedAt,
    ceSignatureData: record.ceSignatureData,
    ceSignedAt: record.ceSignedAt,
    educatorName: record.educatorName,
    wasShared: record.wasShared ?? (record.status === "saved" || (record.status as string) === "submitted"),
  };
}

function loadCases(): LearningCase[] {
  try {
    const stored = localStorage.getItem(storageKey);
    const parsed = stored ? JSON.parse(stored) as Array<Partial<LearningCase> & { id: string; code: string }> : [];
    return parsed.map(normaliseCase);
  } catch {
    return [];
  }
}

function writeCases(records: LearningCase[]) {
  localStorage.setItem(storageKey, JSON.stringify(records));
}

function formatUpdated(value: string) {
  return new Intl.DateTimeFormat("en-SG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function CaseTracker() {
  const [records, setRecords] = useState<LearningCase[]>([]);
  const [active, setActive] = useState<LearningCase | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [findings, setFindings] = useState<IdentifierFinding[]>([]);
  const [acknowledged, setAcknowledged] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const [inviteCode, setInviteCode] = useState("");
  const [sharing, setSharing] = useState(false);
  const [expandedEpaId, setExpandedEpaId] = useState("");

  function mergeSharedReviews(localRecords: LearningCase[], rows: ServerEpaRow[]) {
    const byRecord = new Map<string, ServerEpaRow[]>();
    for (const row of rows) byRecord.set(row.client_record_id, [...(byRecord.get(row.client_record_id) ?? []), row]);
    return localRecords.map((record) => {
      const shared = byRecord.get(record.id); if (!shared) return record;
      const reviews = { ...record.epaReviews };
      for (const row of shared) {
        let assessmentMethods: string[] = [];
        let methodRatings: Record<string, EntrustmentLevel> = {};
        try { assessmentMethods = JSON.parse(row.assessment_methods || "[]") as string[]; } catch { /* retain empty legacy value */ }
        try { methodRatings = JSON.parse(row.method_ratings || "{}") as Record<string, EntrustmentLevel>; } catch { /* retain empty legacy value */ }
        if (!Object.keys(methodRatings).length && row.student_level) methodRatings = Object.fromEntries(assessmentMethods.map((method) => [method, row.student_level as EntrustmentLevel]));
        reviews[row.epa_id] = { studentLevel: (row.student_level ?? "") as EntrustmentLevel, studentFeedback: row.student_feedback, ceLevel: (row.ce_level ?? "") as EntrustmentLevel, ceFeedback: row.ce_feedback, assessmentMethods, methodRatings };
      }
      return { ...record, status: "saved" as const, epaReviews: reviews, ceSignatureData: shared[0].ce_signature_data ?? undefined, ceSignedAt: shared[0].ce_signed_at ?? undefined, educatorName: shared[0].educator_name };
    });
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const local = loadCases();
      setRecords(local);
      setLoaded(true);
      void Promise.all([accountApi.placements(), accountApi.epa()]).then(([placementResult, epaResult]) => {
        setPlacement(placementResult.placements.find((item) => item.status === "active") ?? null);
        const merged = mergeSharedReviews(local, epaResult.encounters); setRecords(merged); writeCases(merged);
      }).catch(() => setNotice("Sign in again to connect or share with your CE."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function startCase() {
    const now = new Date().toISOString();
    setActive({
      id: crypto.randomUUID(),
      code: caseCode(),
      status: "draft",
      cpeBlock: readWorkspaceProfile()?.cpeBlock ?? "CPE 2",
      occurredOn: today(),
      caseCategory: "not-set",
      note: "",
      epaIds: [],
      epaReviews: {},
      updatedAt: now,
    });
    setFindings([]);
    setAcknowledged(false);
    setNotice("");
    setConfirmDelete(false);
    setExpandedEpaId("");
  }

  function editCase(record: LearningCase) {
    setActive(record);
    setFindings([]);
    setAcknowledged(false);
    setNotice("");
    setConfirmDelete(false);
  }

  function updateActive(update: Partial<LearningCase>) {
    if (active?.ceSignedAt) return;
    setActive((record) => record ? {
      ...record,
      ...update,
      status: "draft",
      privacyAcknowledgedAt: undefined,
    } : record);
    setFindings([]);
    setAcknowledged(false);
    setNotice("");
  }

  function toggleEpa(epaId: string) {
    if (!active) return;
    updateActive({
      epaIds: active.epaIds.includes(epaId)
        ? active.epaIds.filter((id) => id !== epaId)
        : [...active.epaIds, epaId],
    });
    setExpandedEpaId(active.epaIds.includes(epaId) ? "" : epaId);
  }

  function updateEpaReview(epaId: string, update: Partial<EpaReview>) {
    if (!active) return;
    const current = active.epaReviews[epaId] ?? { studentLevel: "", ceLevel: "", studentFeedback: "", ceFeedback: "", assessmentMethods: [], methodRatings: {} };
    updateActive({ epaReviews: { ...active.epaReviews, [epaId]: { ...current, ...update } } });
  }

  function toggleAssessmentMethod(epaId: string, method: string) {
    const review = active?.epaReviews[epaId];
    const current = review?.assessmentMethods ?? [];
    if (current.includes(method)) {
      const methodRatings = { ...(review?.methodRatings ?? {}) };
      delete methodRatings[method];
      updateEpaReview(epaId, { assessmentMethods: current.filter((item) => item !== method), methodRatings });
      return;
    }
    updateEpaReview(epaId, { assessmentMethods: [...current, method] });
  }

  function rateAssessmentMethod(epaId: string, method: string, level: EntrustmentLevel) {
    const review = active?.epaReviews[epaId];
    const assessmentMethods = review?.assessmentMethods.includes(method) ? review.assessmentMethods : [...(review?.assessmentMethods ?? []), method];
    const methodRatings = { ...(review?.methodRatings ?? {}), [method]: level };
    updateEpaReview(epaId, { assessmentMethods, methodRatings });
  }

  function persist(record: LearningCase, exitAfterSave = false) {
    const saved = { ...record, updatedAt: new Date().toISOString() };
    const next = [saved, ...records.filter((item) => item.id !== saved.id)];
    setRecords(next);
    writeCases(next);
    if (exitAfterSave) {
      setActive(null);
    } else {
      setActive(saved);
      setNotice("Draft saved on this device.");
    }
  }

  function saveDraft() {
    if (!active) return;
    persist({ ...active, status: "draft" });
  }

  async function completeSave(withAcknowledgement: boolean) {
    if (!active) return;
    if (!placement) { setNotice("Connect to your CE with their placement invite before sharing."); return; }
    if (!active.epaIds.length) { setNotice("Select at least one EPA before sharing with your CE."); return; }
    const incomplete = active.epaIds.find((epaId) => {
      const review = active.epaReviews[epaId];
      return !review?.assessmentMethods?.length || review.assessmentMethods.some((method) => !review.methodRatings?.[method]);
    });
    if (incomplete) { setExpandedEpaId(incomplete); setNotice("Choose at least one assessment method and rate every selected method."); return; }
    setSharing(true); setNotice("");
    try {
      await accountApi.submitEpa({ clientRecordId: active.id, code: active.code, occurredOn: active.occurredOn, caseCategory: active.caseCategory, note: active.note, reviews: active.epaIds.map((epaId) => ({ epaId, studentFeedback: active.epaReviews[epaId]?.studentFeedback ?? "", ceFeedback: active.epaReviews[epaId]?.ceFeedback ?? "", assessmentMethods: active.epaReviews[epaId]?.assessmentMethods ?? [], methodRatings: active.epaReviews[epaId]?.methodRatings ?? {} })) });
      persist({ ...active, status: "saved", wasShared: true, ceSignatureData: undefined, ceSignedAt: undefined, privacyAcknowledgedAt: withAcknowledgement ? new Date().toISOString() : undefined });
      setFindings([]); setAcknowledged(false); setNotice("Shared with your linked CE.");
    } catch (caught) { setNotice(caught instanceof Error ? caught.message : "Could not share this EPA encounter."); }
    finally { setSharing(false); }
  }

  function reviewForSave() {
    if (!active) return;
    const feedbackText = Object.values(active.epaReviews).map((review) => review.studentFeedback).join("\n");
    const nextFindings = findPossibleIdentifiers(`${active.note}\n${feedbackText}`);
    if (nextFindings.length > 0) {
      setFindings(nextFindings);
      setAcknowledged(false);
      setNotice("");
      return;
    }
    void completeSave(false);
  }

  async function connectPlacement() {
    if (inviteCode.trim().length !== 8) return;
    setSharing(true); setNotice("");
    try { const result = await accountApi.acceptInvite(inviteCode.trim().toUpperCase()); setPlacement(result.placement); setInviteCode(""); setNotice(`Connected to ${result.placement.educator_name}.`); }
    catch (caught) { setNotice(caught instanceof Error ? caught.message : "Could not connect this placement."); }
    finally { setSharing(false); }
  }

  async function deleteCase() {
    if (!active) return;
    setSharing(true); setNotice("");
    try {
      await accountApi.deleteEpa(active.id);
    } catch (caught) {
      if (active.wasShared || active.status === "saved") {
        setNotice(caught instanceof Error ? caught.message : "Could not remove this shared EPA encounter.");
        setSharing(false);
        return;
      }
    }
    const next = records.filter((item) => item.id !== active.id);
    setRecords(next);
    writeCases(next);
    setActive(null);
    setConfirmDelete(false);
    setSharing(false);
  }

  async function downloadPdf(record: LearningCase) {
    if (!record.ceSignedAt || !record.ceSignatureData) return;
    setNotice("Preparing PDF...");
    try {
      const studentName = readWorkspaceProfile()?.name;
      await exportEpaPdf({ ...record, studentName }, epaDefinitions);
      setNotice("PDF downloaded.");
    } catch { setNotice("The PDF could not be created on this device."); }
  }

  const submittedRecords = records.filter((record) => record.status === "saved");
  const approvedCount = submittedRecords.filter((record) => Boolean(record.ceSignedAt)).length;
  const pendingCount = submittedRecords.length - approvedCount;

  if (!active) {
    return (
      <section className="case-tracker">
        <div className="page-heading split-heading case-list-heading">
          <div>
            <p className="eyebrow">EPA Tracker</p>
            <h1>Keep a light record of your CPE.</h1>
            <p>Log the encounter now. Add detail only when it is useful.</p>
          </div>
          <button className="primary-button" type="button" onClick={startCase}>
            <Plus size={17} aria-hidden="true" />
            Log encounter
          </button>
        </div>

        <div className="draft-framework-note calm">
          <Check size={17} aria-hidden="true" />
          <span>This tracker organises formative encounters. Entrustment decisions remain with your clinical educator.</span>
        </div>

        <div className="placement-link-card student-placement-card">
          <div><span><strong>{placement ? `Connected to ${placement.educator_name}` : "Connect your clinical educator"}</strong><small>{placement ? `${placement.cpe_block} · ${placement.team}` : "Enter the one-time code your CE created. Only EPA encounters you explicitly share will be visible."}</small></span></div>
          {!placement ? <div className="student-invite-entry"><input value={inviteCode} maxLength={8} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} placeholder="8-character code" aria-label="Placement invite code" /><button className="secondary-button" type="button" disabled={sharing || inviteCode.trim().length !== 8} onClick={() => void connectPlacement()}>Connect</button></div> : <span className="connection-status">Active placement</span>}
        </div>
        {notice ? <span className="case-notice" aria-live="polite">{notice}</span> : null}

        <div className="epa-progress-summary" aria-label="EPA approval progress">
          <article><span>Approved</span><strong>{approvedCount}</strong><small>CE signed</small></article>
          <article><span>Pending approval</span><strong>{pendingCount}</strong><small>Shared, not signed</small></article>
          <article><span>CPE block</span><strong>{readWorkspaceProfile()?.cpeBlock ?? "-"}</strong><small>No fixed quota configured</small></article>
        </div>

        {!loaded ? (
          <div className="case-empty compact"><p>Loading encounters...</p></div>
        ) : records.length > 0 ? (
          <div className="case-list">
            {records.map((record) => {
              const labels = epaDefinitions
                .filter((epa) => record.epaIds.includes(epa.id))
                .map((epa) => epa.code);
              return (
                <button className="case-row" type="button" onClick={() => editCase(record)} key={record.id}>
                  <span className={`case-status ${record.ceSignedAt ? "approved" : record.status}`}>{record.ceSignedAt ? "approved" : record.status === "saved" ? "pending" : "draft"}</span>
                  <span className="case-row-copy">
                    <strong>{record.cpeBlock} · {record.code}</strong>
                    <span>{labels.length > 0 ? labels.join(" · ") : "EPA tags can be added later"}</span>
                  </span>
                  <span className="case-updated">{formatUpdated(record.updatedAt)}</span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        ) : (
          <div className="case-empty">
            <h2>No CPE encounters yet</h2>
            <p>Your first record can be saved without answering a questionnaire.</p>
            <button className="secondary-button" type="button" onClick={startCase}>
              <Plus size={17} aria-hidden="true" />
              Log first encounter
            </button>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="case-editor compact-encounter-editor">
      <div className="case-editor-topline">
        <button className="text-button" type="button" onClick={() => setActive(null)}>
          <ArrowLeft size={16} aria-hidden="true" />
          EPA Tracker
        </button>
        <button className="icon-danger-button" type="button" onClick={() => setConfirmDelete(true)} aria-label={`Delete ${active.code}`} title="Delete encounter">
          <Trash2 size={17} aria-hidden="true" />
        </button>
      </div>

      {confirmDelete ? (
        <div className="delete-confirmation" role="alert">
          <span>Delete {active.code}? If shared, it will also disappear from your CE&apos;s list. This cannot be undone.</span>
          <div>
            <button className="secondary-button" type="button" onClick={() => setConfirmDelete(false)}>Cancel</button>
            <button className="danger-button" type="button" disabled={sharing} onClick={() => void deleteCase()}>{sharing ? "Deleting..." : "Delete"}</button>
          </div>
        </div>
      ) : null}

      <div className="case-editor-heading">
        <div>
          <p className="eyebrow">About one minute</p>
          <h1>Log a CPE encounter</h1>
          <p>{active.code}</p>
        </div>
        <span className={`case-status ${active.status}`}>{active.status}</span>
      </div>

      <section className="encounter-basics" aria-labelledby="encounter-basics-title">
        <div className="section-heading-line">
          <div>
            <h2 id="encounter-basics-title">Encounter</h2>
            <p>Only the placement and date are prefilled. Everything else can be added later.</p>
          </div>
        </div>
        <div className="encounter-field-grid">
          <label>
            <span>CPE block <small>from login</small></span>
            <span className="retained-profile-value">{active.cpeBlock}</span>
          </label>
          <label>
            <span>Date</span>
            <input type="date" disabled={Boolean(active.ceSignedAt)} value={active.occurredOn} onChange={(event) => updateActive({ occurredOn: event.target.value })} />
          </label>
          <label>
            <span>Case type <small>optional</small></span>
            <select disabled={Boolean(active.ceSignedAt)} value={active.caseCategory} onChange={(event) => updateActive({ caseCategory: event.target.value as CaseCategory })}>
              <option value="not-set">Not selected</option>
              <option value="routine">Routine</option>
              <option value="non-routine">Non-routine</option>
            </select>
          </label>
          <label className="encounter-note-field">
            <span>Quick note <small>optional</small></span>
            <textarea
              rows={3}
              disabled={Boolean(active.ceSignedAt)}
              maxLength={800}
              value={active.note}
              onChange={(event) => updateActive({ note: event.target.value })}
              placeholder="A short de-identified reminder of what happened"
            />
          </label>
        </div>
      </section>

      <section className="epa-picker compact" aria-labelledby="epa-picker-title">
        <div className="section-heading-line">
          <div>
            <h2 id="epa-picker-title">EPA assessment</h2>
            <p>Select a row, then rate each assessment method used for this encounter.</p>
          </div>
          <span>{active.epaIds.length} selected</span>
        </div>
        <div className="epa-accordion">
          {epaDefinitions.map((epa) => {
            const selected = active.epaIds.includes(epa.id);
            const expanded = selected && expandedEpaId === epa.id;
            const review = active.epaReviews[epa.id] ?? { studentLevel: "", ceLevel: "", studentFeedback: "", ceFeedback: "", assessmentMethods: [], methodRatings: {} };
            const ratedMethods = review.assessmentMethods.filter((method) => review.methodRatings[method]).length;
            return (
              <article className={`epa-accordion-row${selected ? " selected" : ""}`} key={epa.id}>
                <div className="epa-row-header">
                  <label className="epa-include"><input type="checkbox" disabled={Boolean(active.ceSignedAt)} checked={selected} onChange={() => toggleEpa(epa.id)} /><span className="sr-only">Include {epa.code}</span></label>
                  <button type="button" className="epa-row-trigger" aria-expanded={expanded} onClick={() => {
                    if (!selected) { toggleEpa(epa.id); return; }
                    setExpandedEpaId(expanded ? "" : epa.id);
                  }}>
                    <span>{epa.code}</span>
                    <strong>{epa.title}</strong>
                    <small>{selected ? `${ratedMethods}/${review.assessmentMethods.length || 1} method${review.assessmentMethods.length === 1 ? "" : "s"} rated` : "Select to score"}</small>
                    <ChevronDown size={18} aria-hidden="true" />
                  </button>
                </div>
                {expanded ? <div className="epa-row-panel">
                  <fieldset className="epa-method-rating-fieldset">
                    <legend>{active.ceSignedAt ? "Assessment methods and reviewed ratings" : "Assessment methods and self-ratings"} <small>{active.ceSignedAt ? "confirmed by your clinical educator" : "rate each method used"}</small></legend>
                    <div className="epa-method-rating-head" aria-hidden="true"><span>Assessment method</span><span>{active.ceSignedAt ? "Reviewed rating" : "Student rating"}</span></div>
                    <div className="epa-method-rating-list">{epa.assessmentMethods.map((method) => {
                      const methodSelected = review.assessmentMethods.includes(method);
                      const methodRating = review.methodRatings[method] ?? "";
                      return <div className={`epa-method-rating-row${methodSelected ? " selected" : ""}`} key={method}>
                        <label className="epa-method-choice"><input type="checkbox" disabled={Boolean(active.ceSignedAt)} checked={methodSelected} onChange={() => toggleAssessmentMethod(epa.id, method)} /><span>{method}</span></label>
                        <div className="epa-method-score" role="group" aria-label={`${method} student rating`}>{["L1", "L2a", "L2b", "L3a", "L3b"].map((level) => <label className={methodRating === level ? "selected" : ""} key={level}><input type="radio" name={`${epa.id}-${method}`} disabled={Boolean(active.ceSignedAt) || !methodSelected} checked={methodRating === level} onChange={() => rateAssessmentMethod(epa.id, method, level as EntrustmentLevel)} /><span>{level}</span></label>)}</div>
                      </div>;
                    })}</div>
                  </fieldset>
                  <div className="epa-feedback-grid">
                    <label><span>Student reflection <small>optional</small></span><textarea rows={2} disabled={Boolean(active.ceSignedAt)} value={review.studentFeedback} onChange={(event) => updateEpaReview(epa.id, { studentFeedback: event.target.value })} placeholder="What I noticed or would try next" /></label>
                    <label><span>Feedback received from CE <small>fill after supervision</small></span><textarea rows={2} disabled={Boolean(active.ceSignedAt)} value={review.ceFeedback} onChange={(event) => updateEpaReview(epa.id, { ceFeedback: event.target.value })} placeholder="Record the feedback you received; your CE can amend it before signing" /></label>
                  </div>
                </div> : null}
              </article>
            );
          })}
        </div>
          <p className="epa-rating-boundary">These are encounter-specific, formative levels. The CE&apos;s halfway and final summative entrustment decisions remain separate.</p>
      </section>

      {active.ceSignedAt && active.ceSignatureData ? <section className="epa-approval-banner">
        <Award size={22} />
        <div><strong>Approved and signed by your clinical educator</strong><span>{new Date(active.ceSignedAt).toLocaleString("en-SG")}</span></div>
        <button className="primary-button" type="button" onClick={() => void downloadPdf(active)}><Download size={16} />Export PDF</button>
      </section> : null}

      {findings.length > 0 ? (
        <section className="identifier-review" aria-live="polite">
          <div className="identifier-heading">
            <ShieldAlert size={20} aria-hidden="true" />
            <div>
              <h2>Possible identifiers found</h2>
              <p>Please review the quick note before saving it in the tracker.</p>
            </div>
          </div>
          <div className="identifier-findings">
            {findings.map((finding) => (
              <div key={finding.id}>
                <strong>{finding.label}</strong>
                <span>{finding.matches.join(", ")}</span>
              </div>
            ))}
          </div>
          <label className="privacy-confirmation identifier-confirmation">
            <input checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} type="checkbox" />
            <span>I reviewed the flagged text and confirm it is de-identified.</span>
          </label>
          <button className="primary-button" type="button" disabled={!acknowledged || sharing} onClick={() => void completeSave(true)}>
            <Check size={16} aria-hidden="true" />
            Share after review
          </button>
        </section>
      ) : null}

      <div className="case-editor-actions">
        <div className="case-action-buttons">
          <button className="secondary-button" type="button" disabled={Boolean(active.ceSignedAt)} onClick={saveDraft}>
            <Save size={16} aria-hidden="true" />
            Save draft
          </button>
          <button className="primary-button" type="button" disabled={sharing || Boolean(active.ceSignedAt)} onClick={reviewForSave}>
            <Check size={16} aria-hidden="true" />
            {sharing ? "Sharing…" : "Share with CE"}
          </button>
        </div>
        {notice ? <span className="case-notice" aria-live="polite"><Check size={15} aria-hidden="true" />{notice}</span> : null}
      </div>
    </section>
  );
}
