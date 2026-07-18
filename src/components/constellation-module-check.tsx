"use client";

import { ArrowLeft, ArrowRight, Check, CheckCircle2, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ConstellationModule } from "@/lib/constellation-modules";
import { markConstellationModuleComplete, readCompletedConstellationModules } from "@/lib/constellation-progress";

export function ConstellationModuleCheck({ module }: { module: ConstellationModule }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [previouslyCompleted, setPreviouslyCompleted] = useState(false);
  const correct = selected === module.answer;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPreviouslyCompleted(readCompletedConstellationModules().includes(module.id));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [module.id]);

  function chooseAnswer(index: number) {
    setSelected(index);
    if (index === module.answer) {
      markConstellationModuleComplete(module.id);
      setPreviouslyCompleted(true);
    }
  }

  return (
    <article className="lesson-column constellation-module-page">
      <Link className="text-button" href="/companion"><ArrowLeft size={16} />Constellation</Link>
      <div className="lesson-meta"><span>Constellation module</span>{previouslyCompleted ? <span className="module-passed"><CheckCircle2 size={14} />Passed</span> : <span>Complete the check to finish</span>}</div>
      <p className="lesson-source">{module.source}</p>
      <header className="lesson-heading"><h1>{module.title}</h1></header>
      <section className="principle-block"><span>Keep this</span><p>{module.principle}</p></section>
      <section className="knowledge-check">
        <p className="eyebrow">Module check</p>
        <h2>{module.prompt}</h2>
        <div className="option-list">
          {module.options.map((option, index) => (
            <button className={`option-button${selected === index ? " chosen" : ""}`} type="button" key={option} onClick={() => chooseAnswer(index)}>
              <span>{option}</span>{selected === index ? <Check size={17} /> : null}
            </button>
          ))}
        </div>
        {selected !== null ? <div className={`feedback-line ${correct ? "correct" : "retry"}`} aria-live="polite"><strong>{correct ? "Module passed." : "Try once more."}</strong> {correct ? module.feedback : "Return to the principle above and choose the most direct answer."}</div> : null}
      </section>
      <div className="lesson-actions module-actions">
        {module.resourceHref && module.resourceLabel ? <Link className="secondary-button" href={module.resourceHref}>{module.resourceLabel}<ExternalLink size={16} /></Link> : null}
        {correct || previouslyCompleted ? <Link className="primary-button" href="/companion">Return to constellation<ArrowRight size={17} /></Link> : null}
      </div>
    </article>
  );
}
