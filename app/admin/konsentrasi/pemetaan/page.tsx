import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ADMIN_SESSION_COOKIE, isValidAdminToken } from "@/app/lib/admin-session";
import AdminDashboardClient from "../../dashboard-client";

export const metadata = { title: "Form Pemetaan | EXCAMP Admin" };

export default function AdminPemetaanPage() {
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

  return <AdminDashboardClient />;
}

function Loading() {
  return <p role="status" className="px-4 py-8 text-[#655b51] sm:px-6 lg:px-8">Memuat dashboard…</p>;
}
