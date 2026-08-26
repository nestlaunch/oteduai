import { ArrowRight, BookOpenCheck, Compass, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { OctaveStudentOnly } from "@/components/octave-student-only";

export default function LearnPage() {
  return (
    <OctaveStudentOnly>
      <div className="content-column">
        <div className="page-heading split-heading">
          <div>
            <p className="eyebrow">Applied learning</p>
            <h1>Make your clinical reasoning visible.</h1>
          </div>
          <span className="quiet-meta">Open-ended reflection · revisit anytime</span>
        </div>

        <section className="orientation-entry-card">
          <span className="orientation-entry-icon"><Compass size={25} aria-hidden="true" /></span>
          <div><p className="eyebrow">Return to your starting point</p><h2>Revisit your OcTAVE orientation</h2><p>Look back at your original answers, Derrick’s assessment and the plan you recommended. Reflect on what you would keep, change or explore now—without changing your earlier work.</p><span><ShieldCheck size={14} />Your own words · private · not graded</span></div>
          <div className="orientation-entry-actions"><Link className="primary-button" href="/learn/foundations">Revisit my orientation<ArrowRight size={17} /></Link></div>
        </section>

        <Link className="evidence-entry-strip" href="/learn/clinical-reasoning">
          <BookOpenCheck size={20} aria-hidden="true" />
          <span><strong>Clinical reasoning evidence</strong><small>Add journal PDFs and connect each source to the reasoning it substantiates.</small></span>
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </OctaveStudentOnly>
  );
}
