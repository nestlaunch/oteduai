"use client";

import {
  ArrowRight,
  Brain,
  ClipboardList,
  FileText,
  FolderOpen,
  HelpCircle,
  MessageCircle,
  NotebookPen,
  Sparkles,
  Sprout,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { personalityLabel, readWorkspaceProfile, type WorkspaceProfile } from "@/lib/profile";
import { folderDefinitions, readStudentRecords, type StudentRecord } from "@/lib/student-workspace";

const folderIcons = {
  reflection: NotebookPen,
  "session-plan": ClipboardList,
  "session-review": FileText,
  supervision: UsersRound,
  "learning-question": HelpCircle,
  article: FileText,
};

export function MotherFolder() {
  const [profile, setProfile] = useState<WorkspaceProfile | null>(null);
  const [records, setRecords] = useState<StudentRecord[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setProfile(readWorkspaceProfile());
      setRecords(readStudentRecords());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const processed = useMemo(() => records.filter((record) => record.state !== "expressed"), [records]);
  const questions = records.filter((record) => record.kind === "learning-question").length;

  return (
    <div className="mother-folder-page">
      <header className="mother-hero">
        <div>
          <p className="eyebrow">Mother folder</p>
          <h1>{profile?.name ? `Good to see you, ${profile.name}.` : "Your learning lives here."}</h1>
          <p>Capture what happened, make your reasoning visible, and decide what belongs in your knowledge map.</p>
        </div>
        <Link className="companion-card" href="/ask">
          <span className="companion-avatar"><Sprout size={25} aria-hidden="true" /></span>
          <span>
            <small>Your companion</small>
            <strong>{personalityLabel(profile?.companionPersonality)}</strong>
            <em>Ready to think with you</em>
          </span>
          <MessageCircle size={20} aria-hidden="true" />
        </Link>
      </header>

      <section className="learning-status-strip" aria-label="Learning status">
        <div><FolderOpen size={18} /><strong>{records.length}</strong><span>entries captured</span></div>
        <div><Brain size={18} /><strong>{processed.length}</strong><span>processed connections</span></div>
        <div><HelpCircle size={18} /><strong>{questions}</strong><span>questions kept visible</span></div>
      </section>

      <section className="folder-section">
        <div className="section-heading-line">
          <div><p className="eyebrow">Your workspace</p><h2>Choose where today’s learning belongs.</h2></div>
          <span>Stored on this device</span>
        </div>
        <div className="mother-folder-grid">
          <Link className="mother-folder-card featured" href="/cases">
            <span><ClipboardList size={21} /></span>
            <div><strong>Cases</strong><p>De-identified clinical experiences and proposed EPA evidence.</p></div>
            <ArrowRight size={17} />
          </Link>
          {folderDefinitions.map((folder) => {
            const Icon = folderIcons[folder.kind];
            const count = records.filter((record) => record.kind === folder.kind).length;
            return (
              <Link className="mother-folder-card" href={`/workspace?folder=${folder.kind}`} key={folder.kind}>
                <span><Icon size={21} /></span>
                <div><strong>{folder.title}</strong><p>{folder.description}</p><small>{count} {count === 1 ? "entry" : "entries"}</small></div>
                <ArrowRight size={17} />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="knowledge-mirror-preview">
        <div>
          <span className="mirror-icon"><Sparkles size={20} /></span>
          <div><p className="eyebrow">Knowledge mirror</p><h2>This reflects what you have processed—not everything the system knows.</h2></div>
        </div>
        {processed.length ? (
          <div className="mirror-node-row">
            {processed.slice(-5).map((record) => <span key={record.id}>{record.title}</span>)}
          </div>
        ) : (
          <p className="mirror-empty">Your map is intentionally quiet. Complete a learning loop to grow the first connection.</p>
        )}
        <Link className="secondary-button" href="/ask">Start a learning loop<ArrowRight size={16} /></Link>
      </section>
    </div>
  );
}
