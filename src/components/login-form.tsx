"use client";

import { ArrowRight, Building2, GraduationCap, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  PROFILE_STORAGE_KEY,
  readWorkspaceProfile,
  workspaceTeams,
} from "@/lib/profile";

export function LoginForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [team, setTeam] = useState("");
  const [existingId, setExistingId] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const profile = readWorkspaceProfile();
      if (profile) {
        setExistingId(profile.id);
        setName(profile.name);
        const migratedTeam = profile.team === "inpatient-ot" ? "inpatient" : profile.team;
        const knownActiveTeam = workspaceTeams.some((item) => item.value === migratedTeam && item.active);
        setTeam(knownActiveTeam ? migratedTeam : "");
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const selectedTeam = workspaceTeams.find((item) => item.value === team);
  const teamLabel = selectedTeam?.label ?? "";
  const canContinue = useMemo(
    () => Boolean(name.trim() && selectedTeam?.active && teamLabel),
    [name, selectedTeam, teamLabel],
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canContinue) return;

    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({
      id: existingId || crypto.randomUUID(),
      name: name.trim(),
      role: "student",
      roleLabel: "Student",
      team,
      teamLabel,
      updatedAt: new Date().toISOString(),
    }));
    router.push("/companion");
    router.refresh();
  }

  function clearProfile() {
    window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    setExistingId("");
    setName("");
    setTeam("");
  }

  return (
    <main className="login-page">
      <div className="login-brand" aria-label="OT Learning Companion">
        <span className="brand-mark">OT</span>
        <span><strong>Learning</strong><small>Companion</small></span>
      </div>

      <form className="login-panel" onSubmit={submit}>
        <div className="login-heading">
          <span><UserRound size={22} aria-hidden="true" /></span>
          <p className="eyebrow">Student entry</p>
          <h1>{existingId ? "Update your placement." : "Enter your learning companion."}</h1>
          <p>Select the IMH OT team you are attached to for this placement.</p>
        </div>

        <div className="login-fields">
          <label>
            <span>Your name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Name shown in this workspace" autoComplete="name" required />
          </label>
          <label>
            <span>Team attached to</span>
            <span className="select-with-icon">
              <Building2 size={17} aria-hidden="true" />
              <select value={team} onChange={(event) => setTeam(event.target.value)} required>
                <option value="" disabled>Select a team</option>
                {workspaceTeams.map((item) => (
                  <option value={item.value} key={item.value} disabled={!item.active}>
                    {item.label}{item.active ? "" : " - Coming soon"}
                  </option>
                ))}
              </select>
            </span>
          </label>
        </div>

        <button className="primary-button login-submit" type="submit" disabled={!ready || !canContinue}>
          Enter companion<ArrowRight size={17} aria-hidden="true" />
        </button>
        {existingId ? <button className="text-button login-sign-out" type="button" onClick={clearProfile}><LogOut size={15} />Sign out on this device</button> : null}
        <Link className="educator-entry-link" href="/admin"><GraduationCap size={15} />Clinical educator entry</Link>
        <p className="login-footnote">Profile selection is stored on this device. Invite-only authentication will be added with the shared backend.</p>
      </form>
    </main>
  );
}
