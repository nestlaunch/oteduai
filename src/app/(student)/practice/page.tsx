import { ArrowRight, FilePenLine, MessageSquareText, NotebookPen } from "lucide-react";
import Link from "next/link";

const practices = [
  {
    title: "Clinical reasoning coach",
    note: "Observation to problem statement",
    meta: "3 steps · 5 min",
    href: "/practice/problem-statement",
    icon: MessageSquareText,
    tone: "green",
  },
  {
    title: "Documentation practice",
    note: "From narrative to clinical relevance",
    meta: "Guided question",
    href: "/ask?topic=documentation",
    icon: FilePenLine,
    tone: "coral",
  },
  {
    title: "Guided reflection",
    note: "One event, one learning point",
    meta: "Guided question",
    href: "/ask?topic=reflection",
    icon: NotebookPen,
    tone: "yellow",
  },
];

export default function PracticePage() {
  return (
    <div className="content-column">
      <div className="page-heading">
        <p className="eyebrow">Practice</p>
        <h1>Choose one skill to work on.</h1>
      </div>

      <div className="practice-grid">
        {practices.map(({ title, note, meta, href, icon: Icon, tone }) => (
          <Link className="practice-card" href={href} key={title}>
            <span className={`practice-icon ${tone}`}><Icon size={22} aria-hidden="true" /></span>
            <div>
              <strong>{title}</strong>
              <p>{note}</p>
            </div>
            <span className="practice-meta">{meta}</span>
            <ArrowRight className="practice-arrow" size={18} aria-hidden="true" />
          </Link>
        ))}
      </div>

      <div className="privacy-line">
        All exercises use fictional training material. Do not enter patient information.
      </div>
    </div>
  );
}
