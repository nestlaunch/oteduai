import { notFound } from "next/navigation";
import { ConstellationModuleCheck } from "@/components/constellation-module-check";
import { constellationModules, getConstellationModule } from "@/lib/constellation-modules";

export function generateStaticParams() {
  return constellationModules.map(({ id }) => ({ id }));
}

export default async function ConstellationModulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lessonModule = getConstellationModule(id);
  if (!lessonModule) notFound();
  return <ConstellationModuleCheck module={lessonModule} />;
}
