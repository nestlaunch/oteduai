"use client";

import { ArrowLeft, Check, GraduationCap, LogOut, Save, Settings, Sparkles, Type, UsersRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { accountApi } from "@/lib/account-api";
import {
  PROFILE_STORAGE_KEY,
  companionPersonalities,
  cpeBlocks,
  readWorkspaceProfile,
  workspaceTeams,
  type CompanionPersonality,
  type CpeBlock,
  type WorkspaceProfile,
} from "@/lib/profile";

const SETTINGS_KEY = "ot-learning-ui-settings-v1";
type TextSize = "standard" | "comfortable" | "large";
const textSizes: Array<{ id: TextSize; label: string; description: string; scale: string; inverse: string }> = [
  { id: "standard", label: "Standard", description: "Original interface size", scale: "1", inverse: "1" },
  { id: "comfortable", label: "Comfortable", description: "Larger text for everyday use", scale: "1.1", inverse: "0.9091" },
  { id: "large", label: "Large", description: "Largest text and controls", scale: "1.2", inverse: "0.8334" },
];

function applyTextSize(size: TextSize) {
  const setting = textSizes.find((item) => item.id === size) ?? textSizes[1];
  document.documentElement.dataset.textSize = setting.id;
  document.documentElement.style.setProperty("--ui-scale", setting.scale);
  document.documentElement.style.setProperty("--ui-scale-inverse", setting.inverse);
}

export function StudentSettings() {
  const router = useRouter();
  const [textSize, setTextSize] = useState<TextSize>("comfortable");
  const [team, setTeam] = useState("inpatient");
  const [cpeBlock, setCpeBlock] = useState<CpeBlock>("CPE 2");
  const [personality, setPersonality] = useState<CompanionPersonality>("gentle-gardener");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const parsed = JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? "null") as { textSize?: TextSize } | null;
        const storedSize = parsed?.textSize && textSizes.some((item) => item.id === parsed.textSize) ? parsed.textSize : "comfortable";
        setTextSize(storedSize);
        applyTextSize(storedSize);
      } catch { applyTextSize("comfortable"); }
      const profile = readWorkspaceProfile();
      if (profile) {
        setTeam(profile.team);
        setCpeBlock(profile.cpeBlock ?? "CPE 2");
        setPersonality(profile.companionPersonality ?? "gentle-gardener");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function chooseTextSize(size: TextSize) {
    setTextSize(size);
    applyTextSize(size);
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ textSize: size }));
    setNotice("Text size updated on this device.");
    setError("");
  }

  async function saveStudentSettings() {
    const current = readWorkspaceProfile();
    if (!current || saving) return;
    setSaving(true);
    setNotice("");
    setError("");
    try {
      const result = await accountApi.saveProfile({ role: "student", team, cpeBlock, companionPersonality: personality });
      const teamItem = workspaceTeams.find((item) => item.value === result.profile?.team);
      const updated: WorkspaceProfile = {
        ...current,
        name: result.user.name || current.name,
        team: result.profile?.team ?? team,
        teamLabel: teamItem?.label ?? current.teamLabel,
        cpeBlock: (result.profile?.cpe_block ?? cpeBlock) as CpeBlock,
        companionPersonality: (result.profile?.companion_personality ?? personality) as CompanionPersonality,
        updatedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent("workspace-profile-updated", { detail: updated }));
      setNotice("Workspace settings saved.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Settings could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    try { await accountApi.signOut(); } catch { /* clear local access even if the session expired */ }
    window.localStorage.removeItem(PROFILE_STORAGE_KEY);
    router.replace("/login");
    router.refresh();
  }

  return <div className="settings-page content-column">
    <Link className="text-button" href="/companion"><ArrowLeft size={16} />Back to workspace</Link>
    <header className="settings-page-heading"><span><Settings size={23} /></span><div><p className="eyebrow">Workspace settings</p><h1>Make the companion work for you.</h1><p>Adjust readability, placement context and conversational tone. Clinical content and safety boundaries stay the same.</p></div></header>

    <section className="settings-page-section">
      <header><span><Type size={19} /></span><div><h2>Text size</h2><p>Choose a comfortable reading size. This preference is saved only on this device.</p></div></header>
      <div className="settings-page-options text-options">{textSizes.map((option) => <button className={textSize === option.id ? "selected" : ""} type="button" onClick={() => chooseTextSize(option.id)} key={option.id}><span className={`text-size-sample ${option.id}`}>Aa</span><span><strong>{option.label}</strong><small>{option.description}</small></span>{textSize === option.id ? <Check size={17} /> : null}</button>)}</div>
    </section>

    <section className="settings-page-section">
      <header><span><UsersRound size={19} /></span><div><h2>Placement context</h2><p>Controls the resources and learning journey shown in your workspace.</p></div></header>
      <div className="settings-page-fields"><label><span>Team</span><select value={team} onChange={(event) => setTeam(event.target.value)}>{workspaceTeams.map((item) => <option value={item.value} disabled={!item.active} key={item.value}>{item.label}{item.active ? "" : " — coming soon"}</option>)}</select></label><label><span><GraduationCap size={14} />CPE block</span><select value={cpeBlock} onChange={(event) => setCpeBlock(event.target.value as CpeBlock)}>{cpeBlocks.map((block) => <option value={block} key={block}>{block}</option>)}</select></label></div>
    </section>

    <section className="settings-page-section">
      <header><span><Sparkles size={19} /></span><div><h2>Companion style</h2><p>Choose how the companion communicates. This changes tone—not its evidence standards or safety boundaries.</p></div></header>
      <div className="settings-page-options personality-options">{companionPersonalities.map((option) => <label className={personality === option.value ? "selected" : ""} key={option.value}><input type="radio" name="settings-personality" checked={personality === option.value} onChange={() => setPersonality(option.value)} /><span><strong>{option.label}</strong><small>{option.detail}</small></span>{personality === option.value ? <Check size={17} /> : null}</label>)}</div>
    </section>

    {error ? <p className="orientation-error" role="alert">{error}</p> : null}
    {notice ? <p className="settings-page-notice" role="status">{notice}</p> : null}
    <div className="settings-page-actions"><button className="primary-button" type="button" onClick={() => void saveStudentSettings()} disabled={saving}><Save size={16} />{saving ? "Saving…" : "Save workspace settings"}</button><button className="secondary-button danger" type="button" onClick={() => void signOut()}><LogOut size={16} />Sign out</button></div>
  </div>;
}
