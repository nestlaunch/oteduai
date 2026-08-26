"use client";

import { ArrowLeft, ArrowRight, CheckCircle2, KeyRound } from "lucide-react";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { AccountRole } from "@/lib/account-api";
import { resetPasswordOnThisDevice } from "@/lib/device-recovery";

function selectedRole(value: string | null): AccountRole {
  return value === "clinical-educator" ? "clinical-educator" : "student";
}

function entryPath(role: AccountRole) {
  return role === "clinical-educator" ? "/admin" : "/login";
}

export function ForgotPasswordFlow() {
  const parameters = useSearchParams();
  const role = selectedRole(parameters.get("role"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState("");
  const valid = Boolean(email && password.length >= 10 && password === confirmation);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true); setError("");
    try {
      await resetPasswordOnThisDevice(email, role, password);
      setComplete(true);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "The reset request could not be sent."); }
    finally { setBusy(false); }
  }

  return <main className={`login-page password-reset-page${role === "clinical-educator" ? " admin-login-page" : ""}`}>
    <div className="login-brand"><span className="brand-mark">TLC</span><span><strong>Therapy</strong><small>Learning Companion</small></span></div>
    <section className="login-panel password-reset-panel">
      <div className="login-heading"><span>{complete ? <CheckCircle2 size={22} /> : <KeyRound size={22} />}</span><p className="eyebrow">{role === "clinical-educator" ? "Clinical educator account" : "Student account"}</p><h1>{complete ? "Password updated." : "Reset on this device."}</h1><p>{complete ? "Your other sessions have been closed. You can now sign in with your new password." : "For this pilot, a previously used browser can reset your password without email."}</p></div>
      {!complete ? <form onSubmit={submit}><div className="login-fields"><label><span>Email</span><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label><label><span>New password</span><input type="password" minLength={10} maxLength={128} autoComplete="new-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label><label><span>Confirm new password</span><input type="password" minLength={10} maxLength={128} autoComplete="new-password" required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label>{confirmation && password !== confirmation ? <small className="password-mismatch">Passwords do not match.</small> : null}</div>{error ? <p className="form-error" role="alert">{error}</p> : null}<button className="primary-button login-submit" type="submit" disabled={!valid || busy}>{busy ? "Updating…" : "Update password"}<ArrowRight size={17} /></button></form> : null}
      <Link className="password-reset-back" href={entryPath(role)}><ArrowLeft size={15} />Back to sign in</Link>
    </section>
  </main>;
}
