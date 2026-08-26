"use client";

import { ArrowRight, BookOpenCheck, Check, ChevronDown, ClipboardCheck, Compass, Copy, GraduationCap, Link2, LockKeyhole, LogOut, RefreshCw, Sparkles, UsersRound } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { accountApi, type Placement, type ServerEpaRow, type ServerOrientationSubmission } from "@/lib/account-api";
import { ADMIN_PROFILE_STORAGE_KEY, type WorkspaceProfile, workspaceTeams } from "@/lib/profile";
import { epaDefinitions } from "@/lib/case-workspace";
import { SignaturePad } from "@/components/signature-pad";
import { registerDeviceRecovery } from "@/lib/device-recovery";

type Mode = "create" | "signin";
const levels = ["L1", "L2a", "L2b", "L3a", "L3b"];

export function AdminPortal() {
  const [profile, setProfile] = useState<WorkspaceProfile | null>(null);
  const [mode, setMode] = useState<Mode>("create");
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [team, setTeam] = useState("");
  const [placements, setPlacements] = useState<Placement[]>([]); const [epaRows, setEpaRows] = useState<ServerEpaRow[]>([]); const [orientationRows, setOrientationRows] = useState<ServerOrientationSubmission[]>([]);
  const [invite, setInvite] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState(""); const [expandedEncounterId, setExpandedEncounterId] = useState("");
  const selectedTeam = workspaceTeams.find((item) => item.value === team);

  const loadDashboard = useCallback(async (silent = false) => {
    try {
      const [placementResult, epaResult, orientationResult] = await Promise.all([accountApi.placements("clinical-educator"), accountApi.epa("clinical-educator"), accountApi.orientationSubmissions("clinical-educator")]);
      setPlacements(placementResult.placements); setEpaRows(epaResult.encounters); setOrientationRows(orientationResult.submissions); if (!silent) setNotice("Workspace refreshed.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to load the workspace."); }
  }, []);

  useEffect(() => { void (async () => {
    try {
      const result = await accountApi.profile("clinical-educator");
      if (result.profile?.role !== "clinical-educator") return;
      const teamItem = workspaceTeams.find((item) => item.value === result.profile?.team);
      const next: WorkspaceProfile = { id: result.user.id, name: result.user.name, role: "clinical-educator", roleLabel: "Clinical educator", team: result.profile.team, teamLabel: teamItem?.label ?? result.profile.team, updatedAt: new Date().toISOString() };
      setProfile(next); window.localStorage.setItem(ADMIN_PROFILE_STORAGE_KEY, JSON.stringify(next)); await registerDeviceRecovery(result.user.email, "clinical-educator"); await loadDashboard(true);
    } catch { /* unauthenticated is expected */ }
  })(); }, [loadDashboard]);

  useEffect(() => {
    if (!profile) return;
    const refresh = () => void loadDashboard(true);
    const interval = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    return () => { window.clearInterval(interval); window.removeEventListener("focus", refresh); };
  }, [loadDashboard, profile]);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      if (mode === "create") { if (!selectedTeam?.active) throw new Error("Choose an active team."); await accountApi.signUp(name.trim(), email.trim(), password, "clinical-educator"); await accountApi.saveProfile({ role: "clinical-educator", team }); }
      else await accountApi.signIn(email.trim(), password, "clinical-educator");
      const result = await accountApi.profile("clinical-educator");
      if (result.profile?.role !== "clinical-educator") throw new Error("This is not a clinical educator account.");
      const teamItem = workspaceTeams.find((item) => item.value === result.profile?.team);
      const next: WorkspaceProfile = { id: result.user.id, name: result.user.name, role: "clinical-educator", roleLabel: "Clinical educator", team: result.profile.team, teamLabel: teamItem?.label ?? result.profile.team, updatedAt: new Date().toISOString() };
      setProfile(next); window.localStorage.setItem(ADMIN_PROFILE_STORAGE_KEY, JSON.stringify(next)); await registerDeviceRecovery(result.user.email, "clinical-educator"); await loadDashboard(true);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to sign in."); }
    finally { setBusy(false); }
  }

  async function createInvite() { setBusy(true); setError(""); try { const result = await accountApi.createInvite(); setInvite(result.code); setNotice("Invite created. It expires in 48 hours and can be used once."); } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not create invite."); } finally { setBusy(false); } }
  async function signOut() { try { await accountApi.signOut("clinical-educator"); } catch {} window.localStorage.removeItem(ADMIN_PROFILE_STORAGE_KEY); setProfile(null); setPlacements([]); setEpaRows([]); setOrientationRows([]); }
  async function saveReview(row: ServerEpaRow, methodRatings: Record<string, string>, ceFeedback: string) { setBusy(true); setError(""); try { await accountApi.reviewEpa({ encounterId: row.encounter_id, epaId: row.epa_id, methodRatings, ceFeedback }); await loadDashboard(true); setNotice("Reviewed ratings and feedback shared with the student."); } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not save feedback."); } finally { setBusy(false); } }
  async function signEncounter(encounterId: string, signatureData: string) { setBusy(true); setError(""); try { await accountApi.signEpa({ encounterId, signatureData }); await loadDashboard(true); setNotice("Signed copy sent back to the student. They can now download the PDF."); } catch (caught) { setError(caught instanceof Error ? caught.message : "Could not sign this encounter."); } finally { setBusy(false); } }

  const encounters = useMemo(() => {
    const map = new Map<string, ServerEpaRow[]>(); for (const row of epaRows) map.set(row.encounter_id, [...(map.get(row.encounter_id) ?? []), row]); return [...map.values()];
  }, [epaRows]);

  const students = useMemo(() => {
    const map = new Map<string, { studentId: string; name: string; cpeBlock: string; encounters: ServerEpaRow[][] }>();
    for (const placement of placements.filter((item) => item.status === "active")) {
      map.set(placement.student_id, { studentId: placement.student_id, name: placement.student_name, cpeBlock: placement.cpe_block, encounters: [] });
    }
    for (const rows of encounters) {
      const first = rows[0];
      const student = map.get(first.student_id) ?? { studentId: first.student_id, name: first.student_name, cpeBlock: first.cpe_block, encounters: [] };
      student.encounters.push(rows);
      map.set(first.student_id, student);
    }
    return [...map.values()];
  }, [encounters, placements]);

  const selectedStudent = students.find((student) => student.studentId === selectedStudentId) ?? students[0];

  if (!profile) return <main className="login-page admin-login-page"><Link className="login-brand" href="/login"><span className="brand-mark">TLC</span><span><strong>Therapy</strong><small>Learning Companion</small></span></Link><form className="login-panel" onSubmit={submit}>
    <div className="login-heading"><span><GraduationCap size={22} /></span><p className="eyebrow">Clinical educator account</p><h1>{mode === "create" ? "Create your educator workspace." : "Welcome back."}</h1><p>Link to a student with a one-time placement code—no Google or Microsoft account required.</p></div>
    <div className="auth-mode-switch"><button type="button" className={mode === "create" ? "active" : ""} onClick={() => setMode("create")}>Create account</button><button type="button" className={mode === "signin" ? "active" : ""} onClick={() => setMode("signin")}>Sign in</button></div>
    <div className="login-fields">{mode === "create" ? <label><span>Your name</span><input value={name} onChange={(e) => setName(e.target.value)} required /></label> : null}<label><span>Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label><label><span>Password</span><input type="password" minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>{mode === "signin" ? <Link className="forgot-password-link" href="/forgot-password?role=clinical-educator">Forgot password?</Link> : null}{mode === "create" ? <label><span>Team to review</span><select value={team} onChange={(e) => setTeam(e.target.value)} required><option value="" disabled>Select a team</option>{workspaceTeams.map((item) => <option value={item.value} disabled={!item.active} key={item.value}>{item.label}{item.active ? "" : " - Coming soon"}</option>)}</select></label> : null}</div>
    {error ? <p className="form-error" role="alert">{error}</p> : null}<button className="primary-button login-submit" disabled={busy || !email || password.length < 10 || (mode === "create" && (!name || !selectedTeam?.active))}>{busy ? "Please wait…" : mode === "create" ? "Create educator account" : "Sign in"}<ArrowRight size={17} /></button><Link className="educator-entry-link" href="/login"><BookOpenCheck size={15} />Student entry</Link>
  </form></main>;

  return <main className="admin-page"><header className="admin-topbar"><Link className="login-brand" href="/admin"><span className="brand-mark">TLC</span><span><strong>Therapy</strong><small>Learning Companion · Educator</small></span></Link><div><span><strong>{profile.name}</strong><small>{profile.teamLabel}</small></span><button type="button" onClick={() => void signOut()} aria-label="Sign out"><LogOut size={17} /></button></div></header>
    <section className="admin-content"><div className="page-heading split-heading"><div><p className="eyebrow">Clinical educator</p><h1>EPA review</h1><p>See only deliberately submitted EPA work from students linked to you.</p></div><button className="secondary-button" type="button" onClick={() => void loadDashboard()}><RefreshCw size={16} />Refresh</button></div>
      <section className="placement-link-card"><div><Link2 size={20} /><span><strong>Link a student placement</strong><small>Create a one-use code for a student in {profile.teamLabel}.</small></span></div><button className="primary-button" onClick={() => void createInvite()} disabled={busy}>Create invite</button>{invite ? <div className="invite-code"><strong>{invite}</strong><button type="button" onClick={() => void navigator.clipboard.writeText(invite)}><Copy size={15} />Copy</button></div> : null}</section>
      <div className="admin-review-grid"><article><UsersRound size={20} /><div><h2>Linked students</h2><p>Active placement connections</p></div><span>{placements.length}</span></article><article><ClipboardCheck size={20} /><div><h2>EPA encounters</h2><p>Submitted for your review</p></div><span>{encounters.length}</span></article><article><LockKeyhole size={20} /><div><h2>Private by design</h2><p>Chats, uploads and Mindmap stay invisible</p></div><span>Protected</span></article></div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}{notice ? <p className="case-notice">{notice}</p> : null}
      <section className="ce-orientation-list"><div className="admin-section-heading"><span><Compass size={21} /></span><div><p className="eyebrow">Pre-placement welcome</p><h2>Orientation notes shared by students</h2><p>These are student-authored starting points, not assessments of readiness or competence.</p></div></div>
        {orientationRows.length ? <div className="ce-orientation-cards">{orientationRows.map((row) => <CeOrientationCard row={row} key={row.id} />)}</div> : <div className="case-empty compact"><h2>No orientation notes shared yet</h2><p>Only a note a student deliberately sends will appear here. Their working answers and chats remain private.</p></div>}
      </section>
      <section className="ce-epa-list"><div className="admin-section-heading"><span><ClipboardCheck size={21} /></span><div><p className="eyebrow">Student submissions</p><h2>EPA review workspace</h2><p>Select a student, scan each EPA status, then open only the encounter you need.</p></div></div>
        {students.length ? <>
          <div className="ce-student-selector" role="tablist" aria-label="Linked students">
            {students.map((student) => {
              const approved = student.encounters.filter((rows) => Boolean(rows[0].ce_signed_at)).length;
              const pending = student.encounters.length - approved;
              return <button type="button" role="tab" aria-selected={student.studentId === selectedStudent?.studentId} className={student.studentId === selectedStudent?.studentId ? "selected" : ""} onClick={() => { setSelectedStudentId(student.studentId); setExpandedEncounterId(""); }} key={student.studentId}>
                <span className="ce-student-avatar">{student.name.trim().slice(0, 1).toUpperCase()}</span>
                <span className="ce-student-selector-copy"><strong>{student.name}</strong><small>{student.cpeBlock} · {student.encounters.length} encounter{student.encounters.length === 1 ? "" : "s"}</small></span>
                <span className="ce-student-counts"><small><b>{pending}</b> pending</small><small><b>{approved}</b> approved</small></span>
              </button>;
            })}
          </div>
          {selectedStudent ? <section className="ce-student-workspace" role="tabpanel">
            <header><div><p className="eyebrow">Selected student</p><h3>{selectedStudent.name}</h3></div><span>{selectedStudent.cpeBlock}</span></header>
            {selectedStudent.encounters.length ? <div className="ce-encounter-list">
              {selectedStudent.encounters.map((rows) => <CeEncounterRow rows={rows} busy={busy} expanded={expandedEncounterId === rows[0].encounter_id} onToggle={() => setExpandedEncounterId((current) => current === rows[0].encounter_id ? "" : rows[0].encounter_id)} onSave={saveReview} onSign={signEncounter} key={rows[0].encounter_id} />)}
            </div> : <div className="case-empty compact"><h2>No EPA submissions from this student</h2><p>Their deliberately shared encounters will appear here automatically.</p></div>}
          </section> : null}
        </> : <div className="case-empty"><h2>No linked students yet</h2><p>Create an invite and ask a student to connect through their EPA Tracker.</p></div>}
      </section>
    </section></main>;
}

type OrientationPackage = { title: string; statement: string; responses: Array<{ question: string; answer: string }>; mohoSort?: Array<{ phrase: string; sourceQuestion: string; category: string }>; organisingResponses: Array<{ question: string; answer: string }>; aiUseNote: string };

function CeOrientationCard({ row }: { row: ServerOrientationSubmission }) {
  const [expanded, setExpanded] = useState(false);
  let content: OrientationPackage | null = null;
  try { content = JSON.parse(row.content_json) as OrientationPackage; } catch { /* Show a safe unavailable state below. */ }
  return <article className={`ce-orientation-card${expanded ? " expanded" : ""}`}>
    <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}><span className="ce-student-avatar">{row.student_name.trim().slice(0, 1).toUpperCase()}</span><span><strong>{row.student_name}</strong><small>{row.cpe_block} · shared {new Date(row.updated_at).toLocaleString("en-SG")}</small></span><span className="case-status saved">Orientation</span><ChevronDown size={18} /></button>
    {expanded ? <div className="ce-orientation-content">{content ? <><div className="ce-orientation-boundary"><Compass size={17} /><span><strong>{content.title}</strong><small>{content.statement}</small></span></div><section><h3>Student&apos;s starting responses</h3>{content.responses.map((entry, index) => <article key={entry.question}><span>{index + 1}</span><div><strong>{entry.question}</strong><p>{entry.answer}</p></div></article>)}</section>{content.mohoSort?.length ? <section className="ce-moho-sort-summary"><h3>Student&apos;s provisional MOHO sort</h3>{content.mohoSort.map((entry, index) => <article key={`${entry.category}-${entry.phrase}`}><span>{index + 1}</span><div><strong>{entry.category}</strong><p>“{entry.phrase}”</p><small>From: {entry.sourceQuestion}</small></div></article>)}</section> : null}<section className="organising"><h3>Organising questions and responses</h3>{content.organisingResponses.map((entry, index) => <article key={entry.question}><span>{index + 1}</span><div><strong>{entry.question}</strong><p>{entry.answer}</p></div></article>)}</section><div className="ce-orientation-ai-note"><Sparkles size={15} /><span><strong>Declared AI use</strong><small>{content.aiUseNote}</small></span></div></> : <p className="form-error">This orientation note could not be read.</p>}</div> : null}
  </article>;
}

function encounterState(rows: ServerEpaRow[]) {
  if (rows[0].ce_signed_at) return { label: "Approved", className: "approved" };
  const reviewed = rows.filter((row) => Boolean(row.ce_updated_at)).length;
  if (reviewed === rows.length) return { label: "Ready to sign", className: "saved" };
  if (reviewed > 0) return { label: "In review", className: "saved" };
  return { label: "Review needed", className: "draft" };
}

function CeEncounterRow({ rows, busy, expanded, onToggle, onSave, onSign }: { rows: ServerEpaRow[]; busy: boolean; expanded: boolean; onToggle: () => void; onSave: (row: ServerEpaRow, methodRatings: Record<string, string>, feedback: string) => Promise<void>; onSign: (encounterId: string, signatureData: string) => Promise<void> }) {
  const first = rows[0];
  const state = encounterState(rows);
  return <article className={`ce-encounter-row${expanded ? " expanded" : ""}`}>
    <button type="button" className="ce-encounter-summary" aria-expanded={expanded} onClick={onToggle}>
      <span className="ce-encounter-date"><strong>{new Date(`${first.occurred_on}T00:00:00`).toLocaleDateString("en-SG", { day: "2-digit", month: "short" })}</strong><small>{first.code}</small></span>
      <span className="ce-encounter-epa-preview">{rows.map((row) => {
        const definition = epaDefinitions.find((item) => item.id === row.epa_id);
        return <span className={row.ce_updated_at ? "reviewed" : ""} key={row.epa_id}><strong>{definition?.code ?? row.epa_id}</strong><small>{row.ce_updated_at ? "reviewed" : "needs review"}</small></span>;
      })}</span>
      <span className={`case-status ${state.className}`}>{state.label}</span>
      <ChevronDown size={19} aria-hidden="true" />
    </button>
    {expanded ? <div className="ce-encounter-details">
      {first.note ? <section className="ce-encounter-note"><span>Student&apos;s de-identified encounter note</span><p>{first.note}</p></section> : null}
      <div className="ce-epa-accordion epa-accordion">{rows.map((row, index) => <CeReviewRow row={row} busy={busy} signed={Boolean(first.ce_signed_at)} initiallyExpanded={index === 0} onSave={onSave} key={row.epa_id} />)}</div>
      <CeSignaturePanel rows={rows} busy={busy} onSign={onSign} />
    </div> : null}
  </article>;
}

function CeReviewRow({ row, busy, signed, initiallyExpanded, onSave }: { row: ServerEpaRow; busy: boolean; signed: boolean; initiallyExpanded: boolean; onSave: (row: ServerEpaRow, methodRatings: Record<string, string>, feedback: string) => Promise<void> }) {
  const [feedback, setFeedback] = useState(row.ce_feedback ?? "");
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const epa = epaDefinitions.find((item) => item.id === row.epa_id);
  let methods: string[] = []; try { methods = JSON.parse(row.assessment_methods || "[]") as string[]; } catch { /* legacy record */ }
  let storedMethodRatings: Record<string, string> = {}; try { storedMethodRatings = JSON.parse(row.method_ratings || "{}") as Record<string, string>; } catch { /* legacy record */ }
  const [methodRatings, setMethodRatings] = useState<Record<string, string>>(() => storedMethodRatings);
  const availableMethods = epa?.assessmentMethods ?? methods;
  const ratingsComplete = methods.every((method) => levels.includes(methodRatings[method]));
  return <article className="epa-accordion-row selected ce-review-accordion">
    <div className="epa-row-header">
      <div className="epa-include ce-epa-state"><ClipboardCheck size={17} aria-hidden="true" /><span className="sr-only">Submitted {epa?.code ?? row.epa_id}</span></div>
      <button type="button" className="epa-row-trigger" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <span>{epa?.code ?? row.epa_id}</span><strong>{epa?.title ?? "EPA"}</strong><small>{methods.length} method{methods.length === 1 ? "" : "s"} · {row.ce_updated_at ? "reviewed" : "review needed"}</small><ChevronDown size={18} aria-hidden="true" />
      </button>
    </div>
    {expanded ? <div className="epa-row-panel ce-epa-row-panel">
      <fieldset className="epa-method-rating-fieldset">
        <legend>Assessment methods and ratings <small>amend the student&apos;s original rating if needed</small></legend>
        <div className="epa-method-rating-head" aria-hidden="true"><span>Assessment method</span><span>Rating</span></div>
        <div className="epa-method-rating-list">{availableMethods.map((method) => {
          const selected = methods.includes(method); const rating = methodRatings[method] || row.student_level || "";
          return <div className={`epa-method-rating-row${selected ? " selected" : ""}`} key={method}>
            <label className="epa-method-choice"><input type="checkbox" checked={selected} disabled readOnly /><span>{method}</span></label>
            <div className="epa-method-score" role="group" aria-label={`${method} rating`}>{levels.map((item) => <label className={selected && rating === item ? "selected" : ""} key={item}><input type="radio" name={`review-${row.encounter_id}-${row.epa_id}-${method}`} checked={selected && rating === item} disabled={signed || !selected} onChange={() => setMethodRatings((current) => ({ ...current, [method]: item }))} /><span>{item}</span></label>)}</div>
          </div>;
        })}</div>
      </fieldset>
      <div className="epa-feedback-grid ce-student-feedback-grid">
        <label><span>Student reflection <small>read-only</small></span><textarea rows={3} disabled value={row.student_feedback || "No student reflection recorded."} readOnly /></label>
        <label><span>Feedback received from CE <small>amend if needed</small></span><textarea rows={3} maxLength={1000} disabled={signed} value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="Amend the feedback recorded by the student before signing" /></label>
      </div>
      <div className="ce-review-save"><span>{signed ? "Included in the signed copy" : ratingsComplete ? "Ratings and feedback ready to save" : "Choose a rating for every selected method"}</span><button className="secondary-button" type="button" disabled={busy || !ratingsComplete || signed} onClick={() => void onSave(row, methodRatings, feedback)}><Check size={15} />{signed ? "Signed" : "Save reviewed ratings"}</button></div>
    </div> : null}
  </article>;
}

function CeSignaturePanel({ rows, busy, onSign }: { rows: ServerEpaRow[]; busy: boolean; onSign: (encounterId: string, signatureData: string) => Promise<void> }) {
  const [signature, setSignature] = useState("");
  const signedAt = rows[0].ce_signed_at;
  const valid = rows.every((row) => Boolean(row.ce_updated_at));
  if (signedAt && rows[0].ce_signature_data) return <section className="ce-signature-complete"><Image src={rows[0].ce_signature_data} width={150} height={68} unoptimized alt="Clinical educator signature" /><div><strong>Signed copy sent to the student</strong><span>Signed {new Date(signedAt).toLocaleString("en-SG")}</span><small>The student can now download the approved encounter as a PDF.</small></div></section>;
  return <section className={`ce-signature-panel${valid ? " ready" : ""}`}><header><span><Check size={18} /></span><div><strong>Clinical educator signature</strong><p>{valid ? "All EPA reviews are saved. Sign below to send the approved copy back to the student." : "Save the reviewed method ratings for every selected EPA to unlock the signature field."}</p></div></header>{valid ? <div className="ce-signature-workspace"><SignaturePad onChange={setSignature} /><button className="primary-button" type="button" disabled={busy || !signature} onClick={() => void onSign(rows[0].encounter_id, signature)}>Sign and send copy to student</button></div> : null}</section>;
}
