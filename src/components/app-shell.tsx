"use client";

import {
  BookOpen,
  BrainCircuit,
  ClipboardList,
  Compass,
  Library,
  MessageCircle,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { readWorkspaceProfile, type WorkspaceProfile } from "@/lib/profile";

const navigation = [
  { label: "Companion", mobileLabel: "Companion", href: "/companion", icon: Compass },
  { label: "Cases", mobileLabel: "Cases", href: "/cases", icon: ClipboardList },
  { label: "Learn", mobileLabel: "Learn", href: "/learn", icon: BookOpen },
  { label: "Practice", mobileLabel: "Practice", href: "/practice", icon: BrainCircuit },
  { label: "Ask", mobileLabel: "Ask", href: "/ask", icon: MessageCircle },
  { label: "Activity bank", mobileLabel: "Activities", href: "/activities", icon: Library },
];

function Brand() {
  return (
    <Link className="brand" href="/companion" aria-label="OT Learning Companion home">
      <span className="brand-mark">OT</span>
      <span className="brand-copy">
        <strong>Learning</strong>
        <span>Companion</span>
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [profile, setProfile] = useState<WorkspaceProfile | null>(null);
  const [profileReady, setProfileReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = readWorkspaceProfile();
      const studentProfile = stored?.role === "student" ? stored : null;
      setProfile(studentProfile);
      setProfileReady(true);
      if (!studentProfile) router.replace("/login");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  if (!profileReady || !profile) {
    return <div className="app-loading"><span className="brand-mark">OT</span><p>Opening workspace...</p></div>;
  }

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <Brand />
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(({ label, href, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                className={`nav-link${active ? " active" : ""}`}
                href={href}
                key={href}
                aria-current={active ? "page" : undefined}
              >
                <Icon aria-hidden="true" size={19} strokeWidth={1.9} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-note">
          <span className="status-dot" />
          <span>{profile.teamLabel}</span>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="mobile-brand">
            <Brand />
          </div>
          <span className="context-label"><strong>{profile.name}</strong><small>{profile.teamLabel} / {profile.roleLabel}</small></span>
          <Link className="profile-button" href="/login" aria-label="Change workspace profile" title="Change workspace profile">
            <UserRound size={18} aria-hidden="true" />
          </Link>
        </header>
        <main className="page-content">{children}</main>
      </div>

      <nav className="bottom-nav" aria-label="Main navigation">
        {navigation.map(({ mobileLabel, href, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              className={`bottom-link${active ? " active" : ""}`}
              href={href}
              key={href}
              aria-current={active ? "page" : undefined}
            >
              <Icon aria-hidden="true" size={20} strokeWidth={1.9} />
              <span>{mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
