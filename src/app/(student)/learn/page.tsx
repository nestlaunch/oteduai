import { ArrowRight, BookOpen, BookOpenCheck, Clock3 } from "lucide-react";
import Link from "next/link";
import { learningModules } from "@/lib/learning";

export default function LearnPage() {
  return (
    <div className="content-column">
      <div className="page-heading split-heading">
        <div>
          <p className="eyebrow">IMH OT learning path</p>
          <h1>Follow the local reasoning sequence.</h1>
        </div>
        <span className="quiet-meta">10 process steps</span>
      </div>

      <Link className="continue-strip" href="/learn/ot-process">
        <span className="continue-icon"><BookOpen size={21} aria-hidden="true" /></span>
        <span className="continue-copy">
          <span>Start the pathway</span>
          <strong>Translate the referral into an occupational question</strong>
        </span>
        <span className="continue-progress">1 of 10</span>
        <ArrowRight size={18} aria-hidden="true" />
      </Link>

      <Link className="evidence-entry-strip" href="/learn/clinical-reasoning">
        <BookOpenCheck size={20} aria-hidden="true" />
        <span><strong>Clinical reasoning evidence</strong><small>Add journal PDFs and connect each source to the reasoning it substantiates.</small></span>
        <ArrowRight size={17} aria-hidden="true" />
      </Link>

      <section className="module-section">
        <h2>IMH acute psychiatry OT process</h2>
        <div className="module-list">
          {learningModules.map((module) => (
            <Link className="module-row" href={`/learn/${module.slug}`} key={module.slug}>
              <span className="module-number">{module.number}</span>
              <span className="module-copy">
                <strong>{module.title}</strong>
                <span>{module.description}</span>
              </span>
              <span className="module-time"><Clock3 size={14} aria-hidden="true" /> {module.duration}</span>
              <ArrowRight className="module-arrow" size={18} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
