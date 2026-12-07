import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ADMIN_SESSION_COOKIE, isValidAdminToken } from "@/app/lib/admin-session";
import AuditClient from "./audit-client";

export const metadata = { title: "Audit Log | EXCAMP Admin" };

export default function AdminAuditPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Authenticated />
    </Suspense>
  );
}

async function Authenticated() {
  await connection();
  const cookieStore = await cookies();
  if (!isValidAdminToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) redirect("/admin/login");

  return <AuditClient />;
}

function Loading() {
  return <p role="status" className="px-4 py-8 text-[#655b51] sm:px-6 lg:px-8">Memuat log…</p>;
}
