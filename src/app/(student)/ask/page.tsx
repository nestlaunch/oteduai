import { Suspense } from "react";
import { AskCompanion } from "@/components/ask-companion";

export default function AskPage() {
  return (
    <Suspense>
      <AskCompanion />
    </Suspense>
  );
}
