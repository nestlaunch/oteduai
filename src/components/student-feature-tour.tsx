"use client";

import { ArrowLeft, ArrowRight, Check, FolderOpen, Upload, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { featureTourKey } from "@/lib/onboarding";

const tourSteps = [
  {
    target: "workspace-main",
    eyebrow: "Your TLC workspace",
    title: "This is your private learning space.",
    body: "Your day-to-day work starts here. TLC keeps private source work separate from evidence you deliberately submit.",
  },
  {
    target: "upload-sources",
    eyebrow: "My Folder · Sources",
    title: "Upload several sources together.",
    body: "Choose multiple de-identified files, review the detected source type and add optional notes before processing them.",
  },
  {
    target: "my-folder-nav",
    eyebrow: "My Folder · Return point",
    title: "Come back to your knowledge base anytime.",
    body: "Past files stay organised here so you can search them and use relevant excerpts when interacting with the companion.",
  },
  {
    target: "epa-nav",
    eyebrow: "EPA Tracker",
    title: "Record placement evidence deliberately.",
    body: "Use EPA Tracker to organise an encounter and submit it for review only when you decide it is ready.",
  },
] as const;

type TargetRect = { top: number; left: number; width: number; height: number };

function visibleTarget(name: string) {
  return Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)).find((element) => {
    const rect = element.getBoundingClientRect();
    const style = window.getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.display !== "none" && style.visibility !== "hidden";
  }) ?? null;
}

export function StudentFeatureTour({ profileId }: { profileId: string }) {
  const pathname = usePathname();
  const [mounted] = useState(() => typeof window !== "undefined");
  const [active, setActive] = useState(false);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<TargetRect | null>(null);

  useEffect(() => {
    if (pathname.replace(/\/$/, "") !== "/workspace") return;
    const timer = window.setTimeout(() => {
      if (!window.localStorage.getItem(featureTourKey(profileId))) setActive(true);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [pathname, profileId]);

  useEffect(() => {
    if (!active) return;
    const targetName = tourSteps[step].target;
    const target = visibleTarget(targetName);
    target?.scrollIntoView({ block: "center", behavior: "smooth" });

    function update() {
      const element = visibleTarget(targetName);
      if (!element) { setRect(null); return; }
      const next = element.getBoundingClientRect();
      setRect({ top: next.top, left: next.left, width: next.width, height: next.height });
    }

    const timer = window.setTimeout(update, 320);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [active, step]);

  function closeTour() {
    window.localStorage.setItem(featureTourKey(profileId), new Date().toISOString());
    setActive(false);
  }

  if (!mounted || !active) return null;

  const current = tourSteps[step];
  const cardWidth = Math.min(390, window.innerWidth - 32);
  const cardLeft = rect
    ? rect.left + rect.width + cardWidth + 28 < window.innerWidth
      ? rect.left + rect.width + 18
      : Math.max(16, Math.min(window.innerWidth - cardWidth - 16, rect.left - cardWidth - 18))
    : Math.max(16, (window.innerWidth - cardWidth) / 2);
  const cardTop = rect
    ? Math.max(16, Math.min(window.innerHeight - 300, rect.top + Math.min(rect.height, 80)))
    : Math.max(16, (window.innerHeight - 280) / 2);

  return createPortal(<div className="feature-tour-layer" role="dialog" aria-modal="true" aria-label="TLC feature tour">
    {rect ? <div className="feature-tour-spotlight" style={{ top: rect.top - 8, left: rect.left - 8, width: rect.width + 16, height: rect.height + 16 }} /> : <div className="feature-tour-dim" />}
    <section className="feature-tour-card" style={{ width: cardWidth, top: cardTop, left: cardLeft }}>
      <header><span><FolderOpen size={18} />Feature tour</span><button type="button" onClick={closeTour} aria-label="Skip feature tour"><X size={18} /></button></header>
      <div className="feature-tour-card-copy"><span>{current.eyebrow}</span><h2>{current.title}</h2><p>{current.body}</p></div>
      {step === 1 ? <div className="feature-tour-tip"><Upload size={16} /><span><strong>Privacy reminder</strong>Use de-identified documents only. Files remain private on this device.</span></div> : null}
      <footer><span>{step + 1} of {tourSteps.length}</span><div>{step > 0 ? <button className="secondary-button" type="button" onClick={() => setStep((value) => value - 1)}><ArrowLeft size={15} />Back</button> : null}{step < tourSteps.length - 1 ? <button className="primary-button" type="button" onClick={() => setStep((value) => value + 1)}>Next<ArrowRight size={15} /></button> : <button className="primary-button" type="button" onClick={closeTour}>Start using TLC<Check size={15} /></button>}</div></footer>
    </section>
  </div>, document.body);
}
