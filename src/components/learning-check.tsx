"use client";

import { ArrowLeft, ArrowRight, Check, Clock3 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { LearningModule } from "@/lib/learning";

type NextModule = Pick<LearningModule, "slug" | "number">;

export function LearningCheck({ module, nextModule }: { module: LearningModule; nextModule?: NextModule }) {
  const [selected, setSelected] = useState<number | null>(null);
  const correct = selected === module.answer;

  return (
    <article className="lesson-column">
      <Link className="text-button" href="/learn"><ArrowLeft size={16} aria-hidden="true" /> All lessons</Link>
      <div className="lesson-meta"><span>IMH OT process {module.number}</span><span><Clock3 size={14} aria-hidden="true" /> {module.duration}</span></div>
      <p className="lesson-source">{module.source}</p>
      <header className="lesson-heading">
        <h1>{module.title}</h1>
        <p>{module.description}</p>
      </header>

      <section className="principle-block">
        <span>Keep this</span>
        <p>{module.principle}</p>
      </section>

      <section className="knowledge-check">
        <p className="eyebrow">Check your thinking</p>
        <h2>{module.prompt}</h2>
        <div className="option-list">
          {module.options.map((option, index) => (
            <button
              className={`option-button${selected === index ? " chosen" : ""}`}
              type="button"
              key={option}
              onClick={() => setSelected(index)}
            >
              <span>{option}</span>
              {selected === index ? <Check size={17} aria-hidden="true" /> : null}
            </button>
          ))}
        </div>
        {selected !== null ? (
          <div className={`feedback-line ${correct ? "correct" : "retry"}`} aria-live="polite">
            <strong>{correct ? "Yes." : "Try once more."}</strong> {correct ? module.feedback : "Return to the principle above and choose the most direct answer."}
          </div>
        ) : null}
      </section>

      {correct ? (
        <div className="lesson-actions">
          <Link className="primary-button" href={nextModule ? `/learn/${nextModule.slug}` : "/companion"}>
            {nextModule ? `Continue to lesson ${nextModule.number}` : "Return to constellation"}
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </article>
  );
}
