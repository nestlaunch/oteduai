import { notFound } from "next/navigation";
import { LearningCheck } from "@/components/learning-check";
import { getLearningModule, learningModules } from "@/lib/learning";

export function generateStaticParams() {
  return learningModules.map(({ slug }) => ({ slug }));
}

export default async function LearningModulePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lesson = getLearningModule(slug);
  if (!lesson) notFound();
  const lessonIndex = learningModules.findIndex((module) => module.slug === lesson.slug);
  const nextModule = learningModules[lessonIndex + 1];

  return <LearningCheck key={lesson.slug} module={lesson} nextModule={nextModule} />;
}
