"use client";

import {
  ArrowLeft,
  Check,
  ChevronRight,
  Plus,
  Save,
  Send,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { epaDefinitions } from "@/lib/case-workspace";
import { findPossibleIdentifiers, IdentifierFinding } from "@/lib/identifier-check";

type CaseStatus = "draft" | "submitted";

type LearningCase = {
  id: string;
  code: string;
  status: CaseStatus;
  epaIds: string[];
  responses: Record<string, string>;
  updatedAt: string;
  privacyAcknowledgedAt?: string;
};

const storageKey = "ot-learning-cases-v1";

function caseCode() {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return `CASE-${values[0].toString(36).slice(0, 4).toUpperCase().padStart(4, "0")}`;
}

function loadCases(): LearningCase[] {
  try {
    const stored = localStorage.getItem(storageKey);
    return stored ? JSON.parse(stored) as LearningCase[] : [];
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

function responseKey(epaId: string, criterionId: string) {
  return `${epaId}:${criterionId}`;
}

export function CaseTracker() {
  const [records, setRecords] = useState<LearningCase[]>([]);
  const [active, setActive] = useState<LearningCase | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [findings, setFindings] = useState<IdentifierFinding[]>([]);
  const [acknowledged, setAcknowledged] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setRecords(loadCases());
      setLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const selectedEpas = useMemo(
    () => epaDefinitions.filter((epa) => active?.epaIds.includes(epa.id)),
    [active?.epaIds],
  );

  function startCase() {
    const now = new Date().toISOString();
    setActive({
      id: crypto.randomUUID(),
      code: caseCode(),
      status: "draft",
      epaIds: [],
      responses: {},
      updatedAt: now,
    });
    setFindings([]);
    setAcknowledged(false);
    setNotice("");
    setConfirmDelete(false);
  }

  function editCase(record: LearningCase) {
    setActive(record);
    setFindings([]);
    setAcknowledged(false);
    setNotice("");
    setConfirmDelete(false);
  }

  function updateActive(update: (record: LearningCase) => LearningCase) {
    setActive((record) => record ? {
      ...update(record),
      status: "draft",
      privacyAcknowledgedAt: undefined,
    } : record);
    setFindings([]);
    setAcknowledged(false);
    setNotice("");
  }

  function toggleEpa(epaId: string) {
    updateActive((record) => ({
      ...record,
      epaIds: record.epaIds.includes(epaId)
        ? record.epaIds.filter((id) => id !== epaId)
        : [...record.epaIds, epaId],
    }));
  }

  function updateResponse(key: string, value: string) {
    updateActive((record) => ({
      ...record,
      responses: { ...record.responses, [key]: value },
    }));
  }

  function persist(record: LearningCase, message: string) {
    const saved = { ...record, updatedAt: new Date().toISOString() };
    const next = [saved, ...records.filter((item) => item.id !== saved.id)];
    setRecords(next);
    setActive(saved);
    writeCases(next);
    setNotice(message);
  }

  function saveDraft() {
    if (!active) return;
    persist({ ...active, status: "draft" }, "Draft saved on this device.");
  }

  function completeSubmission(withAcknowledgement: boolean) {
    if (!active) return;
    persist({
      ...active,
      status: "submitted",
      privacyAcknowledgedAt: withAcknowledgement ? new Date().toISOString() : undefined,
    }, "Submitted for CE review.");
    setFindings([]);
    setAcknowledged(false);
  }

  function reviewForSubmission() {
    if (!active) return;
    const text = Object.values(active.responses).join("\n");
    const nextFindings = findPossibleIdentifiers(text);
    if (nextFindings.length > 0) {
      setFindings(nextFindings);
      setAcknowledged(false);
      setNotice("");
      return;
    }
    completeSubmission(false);
  }

  function deleteCase() {
    if (!active) return;
    const next = records.filter((item) => item.id !== active.id);
    setRecords(next);
    writeCases(next);
    setActive(null);
    setConfirmDelete(false);
  }

  if (!active) {
    return (
      <section className="case-tracker">
        <div className="page-heading split-heading case-list-heading">
          <div>
            <p className="eyebrow">Case tracker</p>
            <h1>Build evidence around an EPA.</h1>
          </div>
          <button className="primary-button" type="button" onClick={startCase}>
            <Plus size={17} aria-hidden="true" />
            New case
          </button>
        </div>

        <div className="draft-framework-note">
          <ShieldAlert size={17} aria-hidden="true" />
          <span>Draft EPA mapping. Approved criteria are required before the pilot.</span>
        </div>

        {!loaded ? (
          <div className="case-empty compact"><p>Loading cases...</p></div>
        ) : records.length > 0 ? (
          <div className="case-list">
            {records.map((record) => {
              const labels = epaDefinitions
                .filter((epa) => record.epaIds.includes(epa.id))
                .map((epa) => epa.code);
              return (
                <button className="case-row" type="button" onClick={() => editCase(record)} key={record.id}>
                  <span className={`case-status ${record.status}`}>{record.status}</span>
                  <span className="case-row-copy">
                    <strong>{record.code}</strong>
                    <span>{labels.length > 0 ? labels.join(" · ") : "No EPA selected"}</span>
                  </span>
                  <span className="case-updated">{formatUpdated(record.updatedAt)}</span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        ) : (
          <div className="case-empty">
            <h2>No learning cases yet</h2>
            <p>Create a de-identified record and organise it using the relevant EPA criteria.</p>
            <button className="secondary-button" type="button" onClick={startCase}>
              <Plus size={17} aria-hidden="true" />
              Create first case
            </button>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="case-editor">
      <div className="case-editor-topline">
        <button className="text-button" type="button" onClick={() => setActive(null)}>
          <ArrowLeft size={16} aria-hidden="true" />
          All cases
        </button>
        <button className="icon-danger-button" type="button" onClick={() => setConfirmDelete(true)} aria-label={`Delete ${active.code}`} title="Delete case">
          <Trash2 size={17} aria-hidden="true" />
        </button>
      </div>

      {confirmDelete ? (
        <div className="delete-confirmation" role="alert">
          <span>Delete {active.code}? This cannot be undone.</span>
          <div>
            <button className="secondary-button" type="button" onClick={() => setConfirmDelete(false)}>Cancel</button>
            <button className="danger-button" type="button" onClick={deleteCase}>Delete case</button>
          </div>
        </div>
      ) : null}

      <div className="case-editor-heading">
        <div>
          <p className="eyebrow">Student-owned record</p>
          <h1>{active.code}</h1>
        </div>
        <span className={`case-status ${active.status}`}>{active.status}</span>
      </div>

      <section className="epa-picker" aria-labelledby="epa-picker-title">
        <div className="section-heading-line">
          <div>
            <h2 id="epa-picker-title">EPA tags</h2>
            <p>Select the activities this record provides evidence toward.</p>
          </div>
          <span>{active.epaIds.length} selected</span>
        </div>
        <div className="epa-tag-grid">
          {epaDefinitions.map((epa) => {
            const selected = active.epaIds.includes(epa.id);
            return (
              <button
                type="button"
                className={`epa-tag${selected ? " selected" : ""}`}
                aria-pressed={selected}
                onClick={() => toggleEpa(epa.id)}
                key={epa.id}
              >
                <span>{epa.code}</span>
                <strong>{epa.title}</strong>
                {selected ? <Check size={17} aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      </section>

      {selectedEpas.length > 0 ? (
        <div className="epa-response-list">
          {selectedEpas.map((epa) => (
            <section className="epa-response-section" key={epa.id}>
              <div className="epa-response-heading">
                <span>{epa.code}</span>
                <h2>{epa.title}</h2>
              </div>
              <div className="criteria-fields">
                {epa.criteria.map((criterion) => {
                  const key = responseKey(epa.id, criterion.id);
                  return (
                    <label className="criterion-field" key={criterion.id}>
                      <strong>{criterion.label}</strong>
                      <span>{criterion.prompt}</span>
                      <textarea
                        rows={4}
                        maxLength={1200}
                        value={active.responses[key] ?? ""}
                        onChange={(event) => updateResponse(key, event.target.value)}
                        placeholder="Write a concise de-identified response"
                      />
                    </label>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="case-empty compact">
          <h2>Select at least one EPA</h2>
          <p>The relevant criteria fields will appear here.</p>
        </div>
      )}

      {findings.length > 0 ? (
        <section className="identifier-review" aria-live="polite">
          <div className="identifier-heading">
            <ShieldAlert size={20} aria-hidden="true" />
            <div>
              <h2>Possible identifiers found</h2>
              <p>Review these items before sharing. Detection can miss identifiers and can produce false alarms.</p>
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
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
            />
            <span>I reviewed the flagged text and confirm it is appropriate to share with my CE.</span>
          </label>
          <button className="primary-button" type="button" disabled={!acknowledged} onClick={() => completeSubmission(true)}>
            <Send size={16} aria-hidden="true" />
            Submit after verification
          </button>
        </section>
      ) : null}

      <div className="case-editor-actions">
        <div className="case-action-buttons">
          <button className="secondary-button" type="button" onClick={saveDraft}>
            <Save size={16} aria-hidden="true" />
            Save draft
          </button>
          <button className="primary-button" type="button" onClick={reviewForSubmission} disabled={active.epaIds.length === 0}>
            <Send size={16} aria-hidden="true" />
            Submit to CE
          </button>
        </div>
        {notice ? <span className="case-notice" aria-live="polite"><Check size={15} aria-hidden="true" />{notice}</span> : null}
      </div>
    </section>
  );
}
