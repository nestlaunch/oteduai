"use client";

import { ArrowRight, BookOpenCheck, ClipboardCheck, FolderKanban, GraduationCap, LogOut, UsersRound } from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  ADMIN_PROFILE_STORAGE_KEY,
  readAdminProfile,
  type WorkspaceProfile,
  workspaceTeams,
} from "@/lib/profile";

const reviewAreas = [
  { title: "Student progress", detail: "Review passed modules and placement experience.", icon: UsersRound },
  { title: "Case approvals", detail: "Check de-identified case entries submitted for educator review.", icon: ClipboardCheck },
  { title: "Resource review", detail: "Review activity and knowledge contributions before publication.", icon: FolderKanban },
];

export function AdminPortal() {
  const [profile, setProfile] = useState<WorkspaceProfile | null>(null);
  const [name, setName] = useState("");
  const [team, setTeam] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = readAdminProfile();
      setProfile(stored);
      setName(stored?.name ?? "");
      setTeam(stored?.team ?? "");
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const selectedTeam = useMemo(() => workspaceTeams.find((item) => item.value === team), [team]);
  const canContinue = Boolean(name.trim() && selectedTeam?.active);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canContinue || !selectedTeam) return;
    const nextProfile: WorkspaceProfile = {
      id: profile?.id ?? crypto.randomUUID(),
      name: name.trim(),
      role: "clinical-educator",
      roleLabel: "Clinical educator",
      team,
      teamLabel: selectedTeam.label,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(ADMIN_PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
    setProfile(nextProfile);
  }

  function signOut() {
    window.localStorage.removeItem(ADMIN_PROFILE_STORAGE_KEY);
    setProfile(null);
    setName("");
    setTeam("");
  }

  if (!ready) return <main className="admin-page"><div className="admin-loading">Opening educator workspace...</div></main>;

  if (!profile) {
    return (
      <main className="login-page admin-login-page">
        <Link className="login-brand" href="/login" aria-label="OT Learning Companion student entry">
          <span className="brand-mark">OT</span>
          <span><strong>Learning</strong><small>Companion</small></span>
        </Link>
        <form className="login-panel" onSubmit={submit}>
          <div className="login-heading">
            <span><GraduationCap size={22} aria-hidden="true" /></span>
            <p className="eyebrow">Clinical educator</p>
            <h1>Open the educator workspace.</h1>
            <p>Choose the active team whose student work you are reviewing.</p>
          </div>
          <div className="login-fields">
            <label>
              <span>Your name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Educator name" autoComplete="name" required />
            </label>
            <label>
              <span>Team to review</span>
              <select value={team} onChange={(event) => setTeam(event.target.value)} required>
                <option value="" disabled>Select a team</option>
                {workspaceTeams.map((item) => (
                  <option value={item.value} key={item.value} disabled={!item.active}>
                    {item.label}{item.active ? "" : " - Coming soon"}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button className="primary-button login-submit" type="submit" disabled={!canContinue}>
            Enter educator workspace<ArrowRight size={17} />
          </button>
          <Link className="educator-entry-link" href="/login"><BookOpenCheck size={15} />Student entry</Link>
        </form>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <Link className="login-brand" href="/admin">
          <span className="brand-mark">OT</span>
          <span><strong>Educator</strong><small>Workspace</small></span>
        </Link>
        <div>
          <span><strong>{profile.name}</strong><small>{profile.teamLabel}</small></span>
          <button type="button" onClick={signOut} title="Sign out" aria-label="Sign out"><LogOut size={17} /></button>
        </div>
      </header>
      <section className="admin-content">
        <p className="eyebrow">Clinical educator</p>
        <h1>{profile.teamLabel} review workspace</h1>
        <p className="admin-intro">Student-owned work will appear here for direct review and approval.</p>
        <div className="admin-review-grid">
          {reviewAreas.map(({ title, detail, icon: Icon }) => (
            <article key={title}>
              <Icon size={20} aria-hidden="true" />
              <div><h2>{title}</h2><p>{detail}</p></div>
              <span>No submissions yet</span>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
