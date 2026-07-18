"use client";

import { ArrowLeft, ArrowRight, Check, RotateCcw, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const steps = [
  {
    title: "Start with what was observed.",
    prompt: "Which statement is an observed fact?",
    options: [
      "The person is not motivated.",
      "The person began after a visual demonstration and needed two verbal prompts for the final steps.",
      "The person has impaired cognition.",
    ],
    answer: 1,
    feedback: "This describes visible performance and the support required without assigning a cause.",
  },
  {
    title: "Name the occupation and support.",
    prompt: "Which phrase keeps the occupation central?",
    options: [
      "Has poor sequencing",
      "Requires two verbal prompts to complete the final steps of meal preparation",
      "Needs cognitive rehabilitation",
    ],
    answer: 1,
    feedback: "It names the occupation and the observed level of support before moving to interpretation.",
  },
  {
    title: "Add a cautious contributing factor.",
    prompt: "Which ending avoids overstating the evidence?",
    options: [
      "due to confirmed executive dysfunction",
      "because the person is dependent",
      "with possible sequencing difficulty requiring further functional observation",
    ],
    answer: 2,
    feedback: "It states a possible explanation and keeps the need for further observation visible.",
  },
];

export function ReasoningCoach() {
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [complete, setComplete] = useState(false);
  const current = steps[step];
  const correct = selected === current.answer;

  function continuePractice() {
    if (!correct) return;
    if (step === steps.length - 1) {
      setComplete(true);
      return;
    }
    setStep((value) => value + 1);
    setSelected(null);
  }

  function restart() {
    setStep(0);
    setSelected(null);
    setComplete(false);
  }

  return (
    <div className="coach-column">
      <Link className="text-button" href="/practice"><ArrowLeft size={16} aria-hidden="true" /> Practice</Link>

      <div className="coach-topline">
        <span>Clinical reasoning coach</span>
        <span>{complete ? "Complete" : `${step + 1} of ${steps.length}`}</span>
      </div>
      <div className="progress-track" aria-hidden="true">
        <span style={{ width: `${complete ? 100 : ((step + 1) / steps.length) * 100}%` }} />
      </div>

      <div className="scenario-label">
        <ShieldCheck size={16} aria-hidden="true" /> Fictional training scenario
      </div>

      {!complete ? (
        <section className="coach-step" aria-live="polite">
          <p className="eyebrow">Step {step + 1}</p>
          <h1>{current.title}</h1>
          <p className="coach-prompt">{current.prompt}</p>

          <div className="option-list numbered-options">
            {current.options.map((option, index) => (
              <button
                className={`option-button${selected === index ? " chosen" : ""}`}
                type="button"
                key={option}
                onClick={() => setSelected(index)}
              >
                <span className="option-index">{String.fromCharCode(65 + index)}</span>
                <span>{option}</span>
                {selected === index ? <Check size={17} aria-hidden="true" /> : null}
              </button>
            ))}
          </div>

          {selected !== null ? (
            <div className={`feedback-line ${correct ? "correct" : "retry"}`}>
              <strong>{correct ? "Good observation." : "Not quite."}</strong>{" "}
              {correct ? current.feedback : "Choose the statement closest to what could be seen or heard."}
            </div>
          ) : null}

          <button className="primary-button coach-continue" type="button" disabled={!correct} onClick={continuePractice}>
            {step === steps.length - 1 ? "Build statement" : "Continue"} <ArrowRight size={17} aria-hidden="true" />
          </button>
        </section>
      ) : (
        <section className="completion-panel" aria-live="polite">
          <span className="completion-check"><Check size={25} aria-hidden="true" /></span>
          <p className="eyebrow">Problem statement</p>
          <h1>You kept observation, occupation and uncertainty connected.</h1>
          <blockquote>
            The person requires two verbal prompts to complete the final steps of meal preparation, with possible sequencing difficulty requiring further functional observation.
          </blockquote>
          <div className="button-row">
            <button className="primary-button" type="button" onClick={restart}>
              <RotateCcw size={16} aria-hidden="true" /> Practise again
            </button>
            <Link className="secondary-button" href="/ask?topic=problem-statement">Ask a question</Link>
          </div>
        </section>
      )}
    </div>
  );
}
