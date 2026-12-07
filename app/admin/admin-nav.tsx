'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { usePathname } from 'next/navigation'
import AdminLogoutButton from './logout-button'

type SubmenuItem = { href: string; label: string }
type NavMenu = { label: string; children: SubmenuItem[] }

// Menu utama admin. Tambah menu/sub-menu baru di sini.
const MENUS: NavMenu[] = [
  {
    label: 'Kelas Konsentrasi',
    children: [
      { href: '/admin/konsentrasi/pemetaan', label: 'Form Pemetaan' },
      { href: '/admin/konsentrasi/pembagian', label: 'Pembagian Kelas' },
    ],
  },
  {
    label: 'Try Out',
    children: [
      { href: '/admin/tryout/peserta', label: 'Data Peserta' },
      { href: '/admin/tryout/nilai', label: 'Nilai & Sertifikat' },
    ],
  },
  {
    label: 'Konten Publik',
    children: [
      { href: '/admin/konten/artikel', label: 'Artikel' },
      { href: '/admin/konten/program', label: 'Program' },
      { href: '/admin/konten/pemateri', label: 'Pemateri' },
      { href: '/admin/konten/universitas', label: 'Universitas' },
      { href: '/admin/konten/lembaga', label: 'Lembaga' },
      { href: '/admin/konten/faq', label: 'FAQ' },
    ],
  },
]

// Tautan langsung (bukan dropdown) di navbar admin.
const LINKS: SubmenuItem[] = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/media', label: 'Media' },
  { href: '/admin/audit', label: 'Audit' },
  { href: '/admin/fitur', label: 'Fitur' },
]

type Rect = { top: number; left: number; width: number }

export default function AdminNav() {
  const pathname = usePathname()
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [rect, setRect] = useState<Rect | null>(null)
  const navRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Tutup dropdown saat berpindah rute — adjust state saat prop berubah (tanpa effect).
  const [prevPathname, setPrevPathname] = useState(pathname)
  if (prevPathname !== pathname) {
    setPrevPathname(pathname)
    setOpenMenu(null)
    setRect(null)
  }

  useEffect(() => {
    if (!openMenu) return
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node
      if (navRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpenMenu(null)
      setRect(null)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenMenu(null)
        setRect(null)
      }
    }
    // Scroll/resize bisa membuat panel 'fixed' lepas dari tombolnya → tutup.
    function onScrollOrResize() {
      setOpenMenu(null)
      setRect(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onScrollOrResize, true)
    window.addEventListener('resize', onScrollOrResize)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onScrollOrResize, true)
      window.removeEventListener('resize', onScrollOrResize)
    }
  }, [openMenu])

  const isMenuActive = (menu: NavMenu) =>
    menu.children.some((c) => pathname === c.href || pathname.startsWith(`${c.href}/`))
  const isLinkActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(`${href}/`)

  function toggleMenu(event: ReactMouseEvent<HTMLButtonElement>, label: string) {
    if (openMenu === label) {
      setOpenMenu(null)
      setRect(null)
      return
    }
    const r = event.currentTarget.getBoundingClientRect()
    setRect({ top: r.bottom, left: r.left, width: r.width })
    setOpenMenu(label)
  }

  const activeMenu = openMenu ? MENUS.find((m) => m.label === openMenu) : null
  // Clamp agar panel tidak keluar dari viewport kanan.
  const panelLeft = rect ? Math.max(8, Math.min(rect.left, (typeof window !== 'undefined' ? window.innerWidth : 1200) - 240)) : 0

  return (
    <nav
      aria-label="Navigasi admin"
      className="sticky top-0 z-30 border-b border-[#281311]/15 bg-[#fffcf6]/95 backdrop-blur"
    >
      <div ref={navRef} className="mx-auto w-full max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        {/* Baris 1: brand + tombol keluar */}
        <div className="flex items-center justify-between gap-3">
          <Link href="/admin" className="font-montserrat text-sm font-bold tracking-wide">
            EXCAMP <span className="text-[#9b5c31]">ADMIN</span>
          </Link>
          <AdminLogoutButton />
        </div>

        {/* Baris 2: menu, satu baris bisa digeser horizontal */}
        <div className="mt-2 flex min-w-0 flex-nowrap items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {MENUS.map((menu) => {
            const open = openMenu === menu.label
            const active = isMenuActive(menu)
            return (
              <button
                key={menu.label}
                type="button"
                aria-expanded={open}
                aria-haspopup="true"
                onClick={(event) => toggleMenu(event, menu.label)}
                className={`flex shrink-0 items-center gap-1 rounded-md px-3 py-2 font-montserrat text-sm font-semibold transition-colors ${
                  active ? 'bg-[#281311]/10 text-[#281311]' : 'text-[#281311] hover:bg-[#281311]/5'
                }`}
              >
                {menu.label}
                <svg
                  aria-hidden="true"
                  className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                </svg>
              </button>
            )
          })}
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isLinkActive(link.href) ? 'page' : undefined}
              className={`shrink-0 rounded-md px-3 py-2 font-montserrat text-sm font-semibold transition-colors ${
                isLinkActive(link.href) ? 'bg-[#281311]/10 text-[#281311]' : 'text-[#281311] hover:bg-[#281311]/5'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Panel dropdown (fixed) agar tidak terpotong kontainer scroll */}
      {activeMenu && rect && (
        <div
          ref={panelRef}
          style={{ position: 'fixed', top: rect.top + 8, left: panelLeft }}
          className="z-40 min-w-56 rounded-xl border border-[#281311]/15 bg-[#fffcf6] p-1.5 shadow-xl"
        >
          {activeMenu.children.map((child) => {
            const childActive = pathname === child.href
            return (
              <Link
                key={child.href}
                href={child.href}
                aria-current={childActive ? 'page' : undefined}
                className={`block rounded-lg px-3 py-2 font-montserrat text-sm transition-colors ${
                  childActive ? 'bg-[#281311] font-semibold text-[#f0c77c]' : 'text-[#281311] hover:bg-[#281311]/5'
                }`}
              >
                {child.label}
              </Link>
            )
          })}
        </div>
      )}
    </nav>
  )
}
