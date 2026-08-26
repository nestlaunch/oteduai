"use client";

import {
  BookOpen,
  BookOpenCheck,
  BrainCircuit,
  ClipboardCheck,
  FolderOpen,
  MessageCircle,
  Newspaper,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { readWorkspaceProfile, type WorkspaceProfile } from "@/lib/profile";
import { SettingsMenu } from "@/components/settings-menu";
import { StudentFeatureTour } from "@/components/student-feature-tour";
import { accountApi } from "@/lib/account-api";
import { registerDeviceRecovery } from "@/lib/device-recovery";

const navigation = [
  { label: "My Folder", mobileLabel: "My Folder", href: "/workspace", icon: FolderOpen },
  { label: "EPA Tracker", mobileLabel: "EPA", href: "/cases", icon: ClipboardCheck },
  { label: "Chat", mobileLabel: "Chat", href: "/companion", icon: MessageCircle },
  { label: "Application", mobileLabel: "Learn", href: "/learn", icon: BookOpenCheck, team: "octave" },
  { label: "Evidence", mobileLabel: "Evidence", href: "/evidence", icon: Newspaper, disabled: true, mobileHidden: true },
  { label: "Mindmap", mobileLabel: "Mindmap", href: "/mindmap", icon: BrainCircuit, mobileHidden: true },
  { label: "IMH Resources", mobileLabel: "IMH Resources", href: "/resources", icon: BookOpen },
];

function Brand() {
  return (
    <Link className="brand" href="/workspace" aria-label="Therapy Learning Companion home">
      <span className="brand-mark">TLC</span>
      <span className="brand-copy">
        <strong>Therapy</strong>
        <span>Learning Companion</span>
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isChatPage = pathname.replace(/\/$/, "") === "/companion";
  const router = useRouter();
  const [profile, setProfile] = useState<WorkspaceProfile | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [onboardingReady, setOnboardingReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = readWorkspaceProfile();
      const studentProfile = stored?.role === "student" && stored.cpeBlock ? stored : null;
      setProfile(studentProfile);
      setProfileReady(true);
      if (!studentProfile) router.replace("/login");
      else {
        void accountApi.profile().then((result) => registerDeviceRecovery(result.user.email, "student")).catch(() => {});
        if (studentProfile.team === "octave") {
          void accountApi.onboardingStatus().then((status) => {
            if (status.completed) setOnboardingReady(true);
            else router.replace("/onboarding");
          }).catch(() => router.replace("/onboarding"));
        } else setOnboardingReady(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  useEffect(() => {
    function syncProfile(event: Event) {
      const updated = (event as CustomEvent<WorkspaceProfile>).detail ?? readWorkspaceProfile();
      if (updated?.role === "student") setProfile(updated);
    }
    window.addEventListener("workspace-profile-updated", syncProfile);
    return () => window.removeEventListener("workspace-profile-updated", syncProfile);
  }, []);

  if (!profileReady || !profile || !onboardingReady) {
    return <div className="app-loading"><span className="brand-mark">TLC</span><p>Opening workspace...</p></div>;
  }

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <Brand />
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.filter(({ team }) => !team || team === profile.team).map(({ label, href, icon: Icon, disabled }) => {
            const hrefPath = href.split("?")[0];
            const active = pathname === hrefPath || pathname.startsWith(`${hrefPath}/`);
            if (disabled) {
              return (
                <span className="nav-link disabled" key={href} aria-disabled="true" title="Planned for a future release">
                  <Icon aria-hidden="true" size={19} strokeWidth={1.9} />
                  <span>{label}</span>
                  <small>Later</small>
                </span>
              );
            }
            return (
              <Link
                className={`nav-link${active ? " active" : ""}`}
                href={href}
                key={href}
                data-tour={label === "My Folder" ? "my-folder-nav" : label === "EPA Tracker" ? "epa-nav" : undefined}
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
          <span className="context-label"><strong>{profile.name}</strong><small>{profile.teamLabel} / {profile.cpeBlock ?? "CPE block not set"} / {profile.roleLabel}</small></span>
          <div className="topbar-actions">
            <SettingsMenu />
          </div>
        </header>
        <main className={`page-content${isChatPage ? " chat-page-content" : ""}`}>{children}</main>
      </div>

      <nav className="bottom-nav" aria-label="Main navigation">
        {navigation.filter(({ mobileHidden, team }) => !mobileHidden && (!team || team === profile.team)).map(({ mobileLabel, href, icon: Icon, disabled }) => {
          const hrefPath = href.split("?")[0];
          const active = pathname === hrefPath || pathname.startsWith(`${hrefPath}/`);
          if (disabled) {
            return (
              <span className="bottom-link disabled" key={href} aria-disabled="true" title="Planned for a future release">
                <Icon aria-hidden="true" size={20} strokeWidth={1.9} />
                <span>{mobileLabel}</span>
              </span>
            );
          }
          return (
            <Link
              className={`bottom-link${active ? " active" : ""}`}
              href={href}
              key={href}
              data-tour={mobileLabel === "My Folder" ? "my-folder-nav" : mobileLabel === "EPA" ? "epa-nav" : undefined}
              aria-current={active ? "page" : undefined}
            >
              <Icon aria-hidden="true" size={20} strokeWidth={1.9} />
              <span>{mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
      {profile.team === "octave" ? <StudentFeatureTour profileId={profile.id} /> : null}
    </div>
  );
}
