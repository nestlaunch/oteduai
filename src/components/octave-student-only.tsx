"use client";

import { ArrowLeft, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { accountApi } from "@/lib/account-api";

type AccessState = "checking" | "allowed" | "denied" | "error";

export function OctaveStudentOnly({ children }: { children: React.ReactNode }) {
  const [access, setAccess] = useState<AccessState>("checking");

  useEffect(() => {
    let cancelled = false;
    void accountApi.profile("student")
      .then((result) => {
        if (cancelled) return;
        setAccess(result.profile?.role === "student" && result.profile.team === "octave" ? "allowed" : "denied");
      })
      .catch(() => {
        if (!cancelled) setAccess("error");
      });
    return () => { cancelled = true; };
  }, []);

  if (access === "checking") {
    return <div className="content-column"><p className="quiet-meta" role="status">Checking your OcTAVE attachment…</p></div>;
  }

  if (access === "allowed") return children;

  return (
    <div className="content-column">
      <div className="page-heading">
        <p className="eyebrow"><LockKeyhole size={15} aria-hidden="true" /> OcTAVE students</p>
        <h1>{access === "denied" ? "This application activity is not part of your current attachment." : "We could not verify your attachment."}</h1>
        <p>{access === "denied" ? "These vocational rehabilitation questions are available only to students attached to OcTAVE." : "Refresh the page after checking that you are signed in. Your responses have not been changed."}</p>
      </div>
      <Link className="text-button" href="/companion"><ArrowLeft size={16} aria-hidden="true" /> Back to Chat</Link>
    </div>
  );
}
