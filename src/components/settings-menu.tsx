"use client";

import { Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SettingsMenu() {
  const pathname = usePathname();
  const active = pathname === "/settings" || pathname.startsWith("/settings/");
  return <Link className={`settings-trigger${active ? " active" : ""}`} href="/settings" aria-label="Open settings" title="Settings"><Settings size={18} aria-hidden="true" /></Link>;
}
