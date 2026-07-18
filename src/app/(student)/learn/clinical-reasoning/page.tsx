import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { EvidenceLibrary } from "@/components/evidence-library";

const reasoningLinks = [
  { label: "Occupational question", href: "/learn/ot-process" },
  { label: "MOHO formulation", href: "/learn/moho-formulation" },
  { label: "Frame selection", href: "/learn/for-selection" },
  { label: "Rehabilitation review", href: "/learn/rehab-review" },
];

export default function ClinicalReasoningPage() {
  return (
    <div className="evidence-page">
      <Link className="text-button" href="/companion"><ArrowLeft size={16} />Constellation</Link>
      <header className="evidence-page-heading">
        <p className="eyebrow">Clinical reasoning</p>
        <h1>Reason clearly. Substantiate deliberately.</h1>
        <p>Use local OT knowledge to organise the question, then connect journal evidence to the claim or treatment mechanism it supports.</p>
      </header>

      <nav className="reasoning-links" aria-label="Clinical reasoning modules">
        {reasoningLinks.map((item, index) => (
          <Link href={item.href} key={item.href}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <strong>{item.label}</strong>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        ))}
      </nav>

      <EvidenceLibrary />
    </div>
  );
}
