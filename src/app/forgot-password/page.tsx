import { Suspense } from "react";
import { ForgotPasswordFlow } from "@/components/password-reset-flow";

export default function ForgotPasswordPage() {
  return <Suspense fallback={<main className="login-page"><div className="admin-loading">Opening password recovery…</div></main>}><ForgotPasswordFlow /></Suspense>;
}
