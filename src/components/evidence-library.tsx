"use client";

import {
  BookOpenCheck,
  ExternalLink,
  FileText,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import {
  deleteJournalArticle,
  listJournalArticles,
  saveJournalArticle,
  type JournalArticle,
} from "@/lib/evidence-library";
import { readWorkspaceProfile } from "@/lib/profile";

const reasoningTopics = [
  "OT process",
  "Assessment and observation",
  "MOHO and formulation",
  "Frames of reference",
  "Psychiatric rehabilitation",
  "Cognitive remediation",
  "Therapeutic use of self",
  "Other clinical reasoning",
];

const emptyDraft = {
  title: "",
  authors: "",
  publication: "",
  year: "",
  doiOrUrl: "",
  topic: reasoningTopics[0],
  evidenceNote: "",
};

function readableSize(bytes: number) {
  if (bytes < 1_000_000) return `${Math.max(1, Math.round(bytes / 1_000))} KB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

function titleFromFile(fileName: string) {
  return fileName.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}

export function EvidenceLibrary() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [articles, setArticles] = useState<JournalArticle[]>([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    listJournalArticles()
      .then(setArticles)
      .catch(() => setError("The local evidence library could not be opened in this browser."))
      .finally(() => setLoading(false));
  }, []);

  function updateDraft(field: keyof typeof emptyDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setError("");
    setNotice("");

    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setError("Choose a PDF journal article.");
      event.target.value = "";
      return;
    }
    if (file.size > 25_000_000) {
      setError("The PDF must be 25 MB or smaller for this local prototype.");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
    if (!draft.title.trim()) updateDraft("title", titleFromFile(file.name));
  }

  function clearFile() {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFile || !draft.title.trim() || !draft.evidenceNote.trim()) return;

    setSaving(true);
    setError("");
    setNotice("");
    const profile = readWorkspaceProfile();
    const article: JournalArticle = {
      id: crypto.randomUUID(),
      title: draft.title.trim(),
      authors: draft.authors.trim(),
      publication: draft.publication.trim(),
      year: draft.year.trim(),
      doiOrUrl: draft.doiOrUrl.trim(),
      topic: draft.topic,
      evidenceNote: draft.evidenceNote.trim(),
      fileName: selectedFile.name,
      fileSize: selectedFile.size,
      file: selectedFile,
      teamLabel: profile?.teamLabel ?? "Personal workspace",
      addedAt: new Date().toISOString(),
    };

    try {
      await saveJournalArticle(article);
      setArticles((current) => [article, ...current]);
      setDraft(emptyDraft);
      clearFile();
      setNotice("Journal article added to the Clinical Reasoning evidence library.");
    } catch {
      setError("The article could not be saved in this browser.");
    } finally {
      setSaving(false);
    }
  }

  function openArticle(article: JournalArticle) {
    const url = URL.createObjectURL(article.file);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async function removeArticle(id: string) {
    try {
      await deleteJournalArticle(id);
      setArticles((current) => current.filter((article) => article.id !== id));
      setConfirmDelete(null);
      setNotice("Journal article removed.");
    } catch {
      setError("The article could not be removed.");
    }
  }

  const canSave = Boolean(
    selectedFile
    && draft.title.trim()
    && draft.authors.trim()
    && draft.year.length === 4
    && draft.evidenceNote.trim(),
  );

  return (
    <section className="evidence-library" aria-labelledby="evidence-library-title">
      <div className="evidence-section-heading">
        <div>
          <p className="eyebrow">Journal evidence</p>
          <h2 id="evidence-library-title">Substantiate the reasoning.</h2>
          <p>Add the article, then state exactly which part of clinical reasoning it supports.</p>
        </div>
        <span><BookOpenCheck size={16} />{articles.length} saved</span>
      </div>

      <div className="evidence-guardrail">
        <ShieldCheck size={17} aria-hidden="true" />
        <span>Journal articles only. Do not upload patient material, and confirm that team sharing is permitted by the article licence.</span>
      </div>

      <div className="evidence-layout">
        <form className="evidence-upload-panel" onSubmit={submit}>
          <div className="evidence-panel-title">
            <span>01</span>
            <div><h3>Add an article</h3><p>Saved on this device for the prototype.</p></div>
          </div>

          <div className="evidence-file-field">
            <input ref={fileInputRef} id="journal-pdf" type="file" accept="application/pdf,.pdf" onChange={chooseFile} />
            {selectedFile ? (
              <div className="selected-evidence-file">
                <FileText size={20} aria-hidden="true" />
                <span><strong>{selectedFile.name}</strong><small>{readableSize(selectedFile.size)}</small></span>
                <button type="button" onClick={clearFile} aria-label="Remove selected PDF" title="Remove selected PDF"><X size={16} /></button>
              </div>
            ) : (
              <label htmlFor="journal-pdf"><Upload size={19} aria-hidden="true" /><span><strong>Choose PDF</strong><small>Up to 25 MB</small></span></label>
            )}
          </div>

          <div className="evidence-fields">
            <label><span>Article title</span><input value={draft.title} onChange={(event) => updateDraft("title", event.target.value)} required /></label>
            <label><span>Authors</span><input value={draft.authors} onChange={(event) => updateDraft("authors", event.target.value)} placeholder="e.g. Author, A.; Author, B." required /></label>
            <div className="evidence-field-row">
              <label><span>Journal / publication</span><input value={draft.publication} onChange={(event) => updateDraft("publication", event.target.value)} /></label>
              <label><span>Year</span><input value={draft.year} onChange={(event) => updateDraft("year", event.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" minLength={4} required /></label>
            </div>
            <label><span>DOI or source URL</span><input value={draft.doiOrUrl} onChange={(event) => updateDraft("doiOrUrl", event.target.value)} placeholder="https://doi.org/..." /></label>
            <label><span>Reasoning topic</span><select value={draft.topic} onChange={(event) => updateDraft("topic", event.target.value)}>{reasoningTopics.map((topic) => <option key={topic}>{topic}</option>)}</select></label>
            <label><span>What does this substantiate?</span><textarea value={draft.evidenceNote} onChange={(event) => updateDraft("evidenceNote", event.target.value)} placeholder="Name the claim, model choice or intervention mechanism this article supports." required /></label>
          </div>

          <button className="primary-button evidence-save" type="submit" disabled={!canSave || saving}>
            <Plus size={16} aria-hidden="true" />{saving ? "Saving..." : "Add to evidence library"}
          </button>
        </form>

        <section className="evidence-collection" aria-labelledby="saved-evidence-title">
          <div className="evidence-panel-title">
            <span>02</span>
            <div><h3 id="saved-evidence-title">Saved evidence</h3><p>Open the PDF while working through a reasoning module.</p></div>
          </div>

          {error ? <div className="evidence-message error" role="alert">{error}</div> : null}
          {notice ? <div className="evidence-message success" role="status">{notice}</div> : null}

          {loading ? <p className="evidence-loading">Opening evidence library...</p> : articles.length === 0 ? (
            <div className="evidence-empty"><FileText size={24} aria-hidden="true" /><h3>No journal evidence added yet</h3><p>Your first article will appear here with its clinical reasoning link.</p></div>
          ) : (
            <div className="evidence-list">
              {articles.map((article) => (
                <article className="evidence-item" key={article.id}>
                  <div className="evidence-item-topline"><span>{article.topic}</span><small>{readableSize(article.fileSize)}</small></div>
                  <h3>{article.title}</h3>
                  <p className="evidence-citation">{[article.authors, article.publication, article.year].filter(Boolean).join(" / ") || article.fileName}</p>
                  <blockquote>{article.evidenceNote}</blockquote>
                  <div className="evidence-item-meta"><span>{article.teamLabel}</span><span>{new Date(article.addedAt).toLocaleDateString("en-SG")}</span></div>
                  {confirmDelete === article.id ? (
                    <div className="evidence-delete-confirmation">
                      <span>Remove this article?</span>
                      <button type="button" onClick={() => removeArticle(article.id)}>Remove</button>
                      <button type="button" onClick={() => setConfirmDelete(null)}>Keep</button>
                    </div>
                  ) : (
                    <div className="evidence-item-actions">
                      <button type="button" onClick={() => openArticle(article)}><ExternalLink size={15} />Open PDF</button>
                      {article.doiOrUrl ? <a href={article.doiOrUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} />Source</a> : null}
                      <button className="evidence-remove" type="button" onClick={() => setConfirmDelete(article.id)} aria-label={`Remove ${article.title}`} title="Remove article"><Trash2 size={15} /></button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
