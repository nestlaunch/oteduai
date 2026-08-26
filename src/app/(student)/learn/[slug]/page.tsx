import { notFound } from "next/navigation";
import { LearningCheck } from "@/components/learning-check";
import { OctaveStudentOnly } from "@/components/octave-student-only";
import { getLearningModule, learningModules } from "@/lib/learning";

export function generateStaticParams() {
  return learningModules.map(({ slug }) => ({ slug }));
}

export default async function LearningModulePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lesson = getLearningModule(slug);
  if (!lesson) notFound();

  return <OctaveStudentOnly><LearningCheck key={lesson.slug} module={lesson} /></OctaveStudentOnly>;
}
