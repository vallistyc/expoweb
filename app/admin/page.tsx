import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ADMIN_SESSION_COOKIE, isValidAdminToken } from "@/app/lib/admin-session";
import OverviewClient from "./overview-client";

export const metadata = { title: "Dashboard | EXCAMP 27 Admin" };

export default function AdminPage() {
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

  return <OverviewClient />;
}

function Loading() {
  return <p role="status" className="px-4 py-8 text-[#655b51] sm:px-6 lg:px-8">Memuat dashboard…</p>;
}
