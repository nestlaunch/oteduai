"use client";

import { Check, File, FolderOpen, Plus, Search, ShieldAlert, Trash2, Upload, X } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { documentTitle, extractDocumentText } from "@/lib/document-text";
import { scanIdentifiers } from "@/lib/privacy-scan";
import {
  buildLocalSourceProfile,
  sourceFolderKinds,
  sourceProcessingPolicies,
  type SourceFolderKind,
  type SourceProfile,
} from "@/lib/source-processing";
import { deleteLocalFile, readStudentRecords, saveLocalSource, writeStudentRecords, type StudentRecord } from "@/lib/student-workspace";

type PendingSource = {
  id: string;
  file: File;
  kind: SourceFolderKind;
  notes: string;
  error?: string;
};

function suggestedKind(fileName: string): SourceFolderKind {
  const name = fileName.toLowerCase();
  if (/supervision|educator|feedback/.test(name)) return "supervision";
  if (/session[\s_-]*(review|reflection)|debrief/.test(name)) return "session-review";
  if (/session[\s_-]*plan|treatment[\s_-]*plan/.test(name)) return "session-plan";
  if (/reflection|reflective|journal/.test(name)) return "reflection";
  if (/learning[\s_-]*(question|note)|question/.test(name)) return "learning-question";
  return "article";
}

function fileFormat(fileName: string) {
  const extension = fileName.split(".").pop()?.toUpperCase();
  return extension || "DOCUMENT";
}

export function StudentLibrary() {
  const [records, setRecords] = useState<StudentRecord[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [pendingSources, setPendingSources] = useState<PendingSource[]>([]);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [indexing, setIndexing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const hasHighRiskNote = useMemo(() => pendingSources.some((source) => scanIdentifiers(source.notes).highestRisk === "high"), [pendingSources]);

  useEffect(() => {
    const timer = window.setTimeout(() => setRecords(readStudentRecords()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const documents = records.filter((record) => record.fileName);
  const filtered = documents
    .filter((record) => `${record.title} ${record.body} ${record.fileName ?? ""} ${record.sourceProfile?.summary ?? ""} ${(record.sourceProfile?.keyIdeas ?? []).join(" ")} ${record.extractedText ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setPendingSources((current) => {
      const known = new Set(current.map((source) => `${source.file.name}:${source.file.size}:${source.file.lastModified}`));
      const added = Array.from(files)
        .filter((file) => !known.has(`${file.name}:${file.size}:${file.lastModified}`))
        .map((file) => ({ id: crypto.randomUUID(), file, kind: suggestedKind(file.name), notes: "" }));
      return [...current, ...added];
    });
    setError("");
  }

  function updatePending(id: string, patch: Partial<Pick<PendingSource, "kind" | "notes">>) {
    setPendingSources((current) => current.map((source) => source.id === id ? { ...source, ...patch, error: undefined } : source));
    setError("");
  }

  function resetUpload() {
    setShowAdd(false);
    setError("");
    setPendingSources([]);
    setProcessingLabel("");
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!pendingSources.length || indexing || hasHighRiskNote) return;
    setIndexing(true);
    setError("");
    const addedRecords: StudentRecord[] = [];
    const failedSources: PendingSource[] = [];
    let fallbackCount = 0;

    for (const [index, source] of pendingSources.entries()) {
      setProcessingLabel(`Reading ${index + 1} of ${pendingSources.length}: ${source.file.name}`);
      try {
        const extractedText = await extractDocumentText(source.file);
        if (!extractedText && !source.notes.trim()) throw new Error("No selectable text was found. Use an OCR version or add a note.");
        const documentPrivacy = scanIdentifiers(`${source.file.name}\n${source.notes}\n${extractedText.slice(0, 30_000)}`);
        if (documentPrivacy.highestRisk === "high") throw new Error("Possible identifying information was found. Upload a de-identified copy.");

        const now = new Date().toISOString();
        const recordId = crypto.randomUUID();
        let sourceProfile = buildLocalSourceProfile(source.kind, source.file.name, source.notes, extractedText);
        try {
          const response = await fetch("/api/process-source", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kind: source.kind, title: source.file.name, notes: source.notes, text: extractedText }),
          });
          const result = await response.json() as { profile?: SourceProfile; error?: string };
          if (!response.ok || !result.profile) throw new Error(result.error || "Source processing was unavailable.");
          sourceProfile = result.profile;
        } catch {
          fallbackCount += 1;
        }
        const record: StudentRecord = {
          id: recordId,
          kind: source.kind,
          title: documentTitle(source.file.name),
          body: source.notes.trim(),
          state: "expressed",
          createdAt: now,
          updatedAt: now,
          fileName: source.file.name,
          mimeType: source.file.type,
          sourceProfile,
        };
        await saveLocalSource(recordId, source.file, extractedText);
        addedRecords.push(record);
      } catch (saveError) {
        failedSources.push({ ...source, error: saveError instanceof Error ? saveError.message : "This document could not be indexed." });
      }
    }

    if (addedRecords.length) {
      const next = [...records, ...addedRecords];
      setRecords(next);
      writeStudentRecords(next);
      const fallbackNote = fallbackCount ? ` ${fallbackCount} used a local fallback profile because AI processing was unavailable.` : "";
      setNotice(`${addedRecords.length} ${addedRecords.length === 1 ? "document is" : "documents are"} available to your companion.${fallbackNote}`);
    }
    setPendingSources(failedSources);
    setShowAdd(failedSources.length > 0);
    setError(failedSources.length ? `${failedSources.length} ${failedSources.length === 1 ? "document needs" : "documents need"} attention before uploading.` : "");
    setProcessingLabel("");
    setIndexing(false);
  }

  async function removeRecord(record: StudentRecord) {
    const next = records.filter((item) => item.id !== record.id);
    setRecords(next);
    writeStudentRecords(next);
    await deleteLocalFile(record.id).catch(() => undefined);
    setConfirmDelete(null);
    setNotice(`Removed “${record.title}” from your private knowledge base.`);
  }

  return (
    <div className="student-library-page" data-tour="workspace-main">
      <header className="library-heading">
        <div>
          <p className="eyebrow">My Folder</p>
          <h1>Your private knowledge base.</h1>
          <p>Upload useful documents and add notes only where helpful. Files stay on this device; when you ask the companion, only relevant extracted excerpts and your optional notes are sent to the configured AI.</p>
        </div>
        <button className="primary-button" data-tour="upload-sources" type="button" onClick={() => { setShowAdd(true); setError(""); }}><Plus size={16} />Upload documents</button>
      </header>

      {notice ? <div className="library-notice"><Check size={15} />{notice}</div> : null}
      {showAdd ? <form className="library-add-card upload-only" onSubmit={save}>
        <div><p className="eyebrow">Add private knowledge</p><h2>Upload one or more documents</h2><p>Select PDF, Word (.docx), text or Markdown files. Then review the source type and add optional notes for each document before they are processed.</p></div>
        <label className="knowledge-file-field">
          <span>Documents</span>
          <span className="file-picker"><Upload size={18} />{pendingSources.length ? "Add more documents" : "Choose documents"}<input type="file" multiple accept=".pdf,.docx,.txt,.md" onChange={(event) => { addFiles(event.target.files); event.currentTarget.value = ""; }} /></span>
        </label>
        {pendingSources.length ? <div className="pending-source-list" aria-label="Documents to upload">{pendingSources.map((source, index) => {
          const notePrivacy = scanIdentifiers(source.notes);
          return <article className="pending-source-card" key={source.id}>
            <div className="pending-source-heading"><span className="pending-source-number">{index + 1}</span><div><strong>{source.file.name}</strong><small>{fileFormat(source.file.name)} · {(source.file.size / 1024 / 1024).toFixed(1)} MB</small></div><button type="button" onClick={() => setPendingSources((current) => current.filter((item) => item.id !== source.id))} disabled={indexing} aria-label={`Remove ${source.file.name}`}><X size={15} /></button></div>
            <div className="pending-source-fields">
              <label><span>Source type</span><select value={source.kind} onChange={(event) => updatePending(source.id, { kind: event.target.value as SourceFolderKind })} disabled={indexing}>{sourceFolderKinds.map((kind) => <option value={kind} key={kind}>{sourceProcessingPolicies[kind].label}</option>)}</select></label>
              <label><span>Notes <em>optional</em></span><textarea rows={3} maxLength={2_000} value={source.notes} onChange={(event) => updatePending(source.id, { notes: event.target.value })} placeholder="Context, reminder, or intended use…" disabled={indexing} /></label>
            </div>
            {notePrivacy.highestRisk ? <div className="library-privacy"><ShieldAlert size={16} />{notePrivacy.highestRisk === "high" ? "Remove likely identifying details before saving." : "Review possible identifying details before saving."}</div> : null}
            {source.error ? <div className="library-privacy" role="alert"><ShieldAlert size={16} />{source.error}</div> : null}
          </article>;
        })}</div> : null}
        {error ? <div className="library-privacy" role="alert"><ShieldAlert size={16} />{error}</div> : null}
        {processingLabel ? <p className="upload-progress" role="status">{processingLabel}</p> : null}
        <div className="button-row"><button className="primary-button" disabled={!pendingSources.length || indexing || hasHighRiskNote}>{indexing ? `Processing ${pendingSources.length} ${pendingSources.length === 1 ? "document" : "documents"}…` : `Add ${pendingSources.length || ""} ${pendingSources.length === 1 ? "document" : "documents"}`}</button><button className="secondary-button" type="button" onClick={resetUpload} disabled={indexing}>Cancel</button></div>
      </form> : null}

      <section className="library-files-view">
        <div className="library-tools"><div className="input-with-icon"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search uploaded documents" /></div><span>{documents.length} uploaded {documents.length === 1 ? "document" : "documents"}</span></div>
        {filtered.length ? <div className="library-record-grid">{filtered.map((record) => <article key={record.id}>
          <span className="library-record-icon"><File size={19} /></span>
          <div><small>{record.sourceProfile ? `${sourceProcessingPolicies[record.kind].label} · indexed for companion` : record.extractedText ? "Legacy document · indexed for companion" : "Notes only"}</small><h2>{record.title}</h2>{record.sourceProfile?.summary ? <p>{record.sourceProfile.summary}</p> : record.body ? <p>{record.body}</p> : <p className="record-no-note">No source profile available.</p>}{record.sourceProfile?.suggestedNodeIds.length ? <div className="source-node-tags">{record.sourceProfile.suggestedNodeIds.map((nodeId) => <span key={nodeId}>{nodeId.replaceAll("-", " ")}</span>)}</div> : null}<span className="record-attachment"><File size={12} />{record.fileName}</span></div>
          <button className="library-record-delete" type="button" onClick={() => setConfirmDelete(record.id)} aria-label={`Remove ${record.title}`} title="Remove from My Folder"><Trash2 size={15} /></button>
          {confirmDelete === record.id ? <div className="library-delete-confirmation" role="alert"><span>Remove this document from your private knowledge base?</span><button type="button" onClick={() => removeRecord(record)}>Remove</button><button type="button" onClick={() => setConfirmDelete(null)}>Cancel</button></div> : null}
        </article>)}</div> : <div className="library-empty"><FolderOpen size={25} /><h2>No documents uploaded.</h2><p>Add a de-identified document when you want your companion to use it as private reference material.</p></div>}
      </section>
    </div>
  );
}
