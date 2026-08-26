"use client";

import { useSearchParams } from "next/navigation";
import { StudentFolder } from "@/components/student-folder";
import { studentFolderKinds, type StudentFolderKind } from "@/lib/student-workspace";

export function StudentFolderRoute() {
  const searchParams = useSearchParams();
  const requested = searchParams.get("folder");
  const kind: StudentFolderKind = studentFolderKinds.includes(requested as StudentFolderKind) ? requested as StudentFolderKind : "reflection";
  return <StudentFolder kind={kind} />;
}
