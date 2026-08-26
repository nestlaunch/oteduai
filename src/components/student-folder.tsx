"use client";

import { ArrowRight, Check, Plus, Save, ShieldAlert, Trash2 } from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { scanIdentifiers } from "@/lib/privacy-scan";
import {
  folderDefinitions,
  readStudentRecords,
  writeStudentRecords,
  type KnowledgeState,
  type StudentFolderKind,
  type StudentRecord,
} from "@/lib/student-workspace";

const stateLabels: Record<KnowledgeState, string> = {
  expressed: "Expressed",
  reflected: "Reflected understanding",
  connected: "Connected",
  applied: "Applied",
  revisited: "Revisited",
  "supervisor-confirmed": "Supervisor confirmed",
};

export function StudentFolder({ kind }: { kind: StudentFolderKind }) {
  const definition = folderDefinitions.find((folder) => folder.kind === kind)!;
  const [records, setRecords] = useState<StudentRecord[]>([]);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState("");
  const scan = useMemo(() => scanIdentifiers(`${title}\n${body}`), [title, body]);

  useEffect(() => {
    const timer = window.setTimeout(() => setRecords(readStudentRecords()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  function save(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !body.trim() || scan.highestRisk === "high") return;
    const now = new Date().toISOString();
    const next: StudentRecord[] = [...records, {
      id: crypto.randomUUID(), kind, title: title.trim(), body: body.trim(), state: "expressed", createdAt: now, updatedAt: now,
      supervisorIntroduced: kind === "supervision",
    }];
    setRecords(next);
    writeStudentRecords(next);
    setTitle(""); setBody(""); setEditing(false);
    setNotice("Saved as expressed knowledge. Process it with your companion before it enters your map.");
  }

  function remove(id: string) {
    const next = records.filter((record) => record.id !== id);
    setRecords(next); writeStudentRecords(next);
  }

  const folderRecords = records.filter((record) => record.kind === kind).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="student-folder-page">
      <header className="folder-page-heading">
        <div><p className="eyebrow">Mother folder</p><h1>{definition.title}</h1><p>{definition.description}</p></div>
        <button className="primary-button" type="button" onClick={() => setEditing((value) => !value)}><Plus size={16} />New entry</button>
      </header>

      {editing ? (
        <form className="folder-entry-form" onSubmit={save}>
          <div><p className="eyebrow">Express first</p><h2>{definition.prompt}</h2><p>The companion will not improve this initial account. Your original thinking is preserved.</p></div>
          <label><span>Entry title</span><input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} placeholder="A title you will recognise later" /></label>
          <label><span>Your account</span><textarea value={body} onChange={(event) => setBody(event.target.value)} rows={8} maxLength={4000} placeholder="Write in your own words…" /></label>
          {scan.highestRisk ? <div className={`folder-privacy-warning risk-${scan.highestRisk}`}><ShieldAlert size={17} /><span>{scan.highestRisk === "high" ? "Remove likely patient identifiers before saving." : "Possible identifying detail detected. Review and de-identify where possible."}</span></div> : null}
          <div className="button-row"><button className="primary-button" disabled={!title.trim() || !body.trim() || scan.highestRisk === "high"}><Save size={16} />Save original account</button><button className="secondary-button" type="button" onClick={() => setEditing(false)}>Cancel</button></div>
        </form>
      ) : null}

      {notice ? <div className="folder-notice"><Check size={16} />{notice}</div> : null}

      <div className="folder-record-list">
        {folderRecords.length ? folderRecords.map((record) => (
          <article key={record.id}>
            <div className="record-state"><span>{stateLabels[record.state]}</span><small>{new Date(record.updatedAt).toLocaleDateString()}</small></div>
            <div><h2>{record.title}</h2><p>{record.body}</p></div>
            <div className="record-actions"><Link href={`/ask?record=${record.id}`}>Process with companion<ArrowRight size={15} /></Link><button type="button" onClick={() => remove(record.id)} aria-label={`Delete ${record.title}`}><Trash2 size={15} /></button></div>
          </article>
        )) : <div className="folder-empty"><h2>No entries yet</h2><p>This folder grows from your experiences, not from the reference library.</p></div>}
      </div>
    </div>
  );
}
