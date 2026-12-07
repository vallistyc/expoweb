'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import AdminNav from './admin-nav'

// Membungkus halaman admin dengan navbar. Halaman login tampil polos (tanpa navbar).
export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  if (pathname === '/admin/login') return <>{children}</>

  return (
    <div className="min-h-svh bg-[#f4ecdc] text-[#1e1608]">
      <AdminNav />
      <div className="py-8 md:py-12">{children}</div>
    </div>
  )
}
