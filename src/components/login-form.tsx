"use client";

import { ArrowRight, Building2, GraduationCap, UserRound } from "lucide-react";
import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { accountApi } from "@/lib/account-api";
import { PROFILE_STORAGE_KEY, cpeBlocks, companionPersonalities, type CpeBlock, type CompanionPersonality, workspaceTeams } from "@/lib/profile";
import { registerDeviceRecovery } from "@/lib/device-recovery";

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"create" | "signin">("create");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [team, setTeam] = useState("");
  const [cpeBlock, setCpeBlock] = useState<CpeBlock | "">("");
  const [personality, setPersonality] = useState<CompanionPersonality>("gentle-gardener");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selectedTeam = workspaceTeams.find((item) => item.value === team);
  const canContinue = useMemo(() => mode === "signin" ? Boolean(email && password) : Boolean(name.trim() && email && password.length >= 10 && selectedTeam?.active && cpeBlock), [mode, email, password, name, selectedTeam, cpeBlock]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canContinue || busy) return;
    setBusy(true); setError("");
    try {
      if (mode === "create") {
        await accountApi.signUp(name.trim(), email.trim(), password);
        await accountApi.saveProfile({ role: "student", team, cpeBlock, companionPersonality: personality });
      } else {
        await accountApi.signIn(email.trim(), password);
      }
      const result = await accountApi.profile();
      if (!result.profile || result.profile.role !== "student") throw new Error("This is not a student account. Use clinical educator entry instead.");
      await registerDeviceRecovery(result.user.email, "student");
      const teamItem = workspaceTeams.find((item) => item.value === result.profile?.team);
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({
        id: result.user.id, name: result.user.name, role: "student", roleLabel: "Student",
        team: result.profile.team, teamLabel: teamItem?.label ?? result.profile.team,
        cpeBlock: result.profile.cpe_block, companionPersonality: result.profile.companion_personality,
        updatedAt: new Date().toISOString(),
      }));
      const onboarding = await accountApi.onboardingStatus();
      router.push(onboarding.completed ? "/workspace" : "/onboarding"); router.refresh();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to sign in."); }
    finally { setBusy(false); }
  }

  return <main className="login-page">
    <div className="login-brand"><span className="brand-mark">TLC</span><span><strong>Therapy</strong><small>Learning Companion</small></span></div>
    <form className="login-panel" onSubmit={submit}>
      <div className="login-heading"><span><UserRound size={22} /></span><p className="eyebrow">Student account</p><h1>{mode === "create" ? "Create your learning workspace." : "Welcome back."}</h1><p>Your CPE block stays with your account. Only EPA encounters you deliberately share are visible to your linked CE.</p></div>
      <div className="auth-mode-switch"><button type="button" className={mode === "create" ? "active" : ""} onClick={() => { setMode("create"); setError(""); }}>Create account</button><button type="button" className={mode === "signin" ? "active" : ""} onClick={() => { setMode("signin"); setError(""); }}>Sign in</button></div>
      <div className="login-fields">
        {mode === "create" ? <label><span>Your name</span><input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required /></label> : null}
        <label><span>Email</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
        <label><span>Password</span><input type="password" minLength={10} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "create" ? "new-password" : "current-password"} required /></label>
        {mode === "signin" ? <Link className="forgot-password-link" href="/forgot-password?role=student">Forgot password?</Link> : null}
        {mode === "create" ? <>
          <label><span>Team attached to</span><span className="select-with-icon"><Building2 size={17} /><select value={team} onChange={(event) => setTeam(event.target.value)} required><option value="" disabled>Select a team</option>{workspaceTeams.map((item) => <option value={item.value} key={item.value} disabled={!item.active}>{item.label}{item.active ? "" : " - Coming soon"}</option>)}</select></span></label>
          <label><span>CPE block</span><span className="select-with-icon"><GraduationCap size={17} /><select value={cpeBlock} onChange={(event) => setCpeBlock(event.target.value as CpeBlock)} required><option value="" disabled>Select your CPE block</option>{cpeBlocks.map((block) => <option value={block} key={block}>{block}</option>)}</select></span></label>
          <fieldset className="personality-picker"><legend>Choose your companion</legend><p>This changes tone only.</p><div>{companionPersonalities.map((item) => <label className={personality === item.value ? "selected" : ""} key={item.value}><input type="radio" checked={personality === item.value} onChange={() => setPersonality(item.value)} /><span><strong>{item.label}</strong><small>{item.detail}</small></span></label>)}</div></fieldset>
        </> : null}
      </div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <button className="primary-button login-submit" type="submit" disabled={!canContinue || busy}>{busy ? "Please wait…" : mode === "create" ? "Create student account" : "Sign in"}<ArrowRight size={17} /></button>
      <Link className="educator-entry-link" href="/admin"><GraduationCap size={15} />Clinical educator entry</Link>
      <p className="login-footnote">Your account and submitted EPA records are stored securely. Chats, Mindmap and uploaded resources remain private on this device.</p>
    </form>
  </main>;
}
