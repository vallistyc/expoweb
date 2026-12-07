import { redirect } from "next/navigation";

// /admin/konsentrasi = induk menu; default ke sub-menu Form Pemetaan.
export default function AdminKonsentrasiPage() {
  redirect("/admin/konsentrasi/pemetaan");
}
