"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

const iconClass = "size-4 shrink-0";
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, viewBox: "0 0 24 24" } as const;

const ICONS: Record<string, ReactNode> = {
  beranda: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 11.5 12 4l9 7.5M5.5 10v9h13v-9" />
    </svg>
  ),
  informasi: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 5h13v14H4zM17 8h3v11H6M7 9h7M7 12h7M7 15h5" />
    </svg>
  ),
  program: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="m12 3 9 5-9 5-9-5 9-5ZM3 13l9 5 9-5" />
    </svg>
  ),
  menu: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
    </svg>
  ),
};

const CHILD_ICONS: Record<string, ReactNode> = {
  list: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  ),
  book: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2zM8 3v18" />
    </svg>
  ),
  pencil: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  ),
  bulb: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.3 1 2.5h6c0-1.2.3-1.8 1-2.5A6 6 0 0 0 12 3Z" />
    </svg>
  ),
  briefcase: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16v13H4zM9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  presentation: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2 3h20M4 3v9h16V3M12 12v5M8 21l4-4 4 4" />
    </svg>
  ),
  userPlus: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M19 8v6M22 11h-6" />
    </svg>
  ),
  checkSquare: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" />
    </svg>
  ),
  filePlus: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 18v-6M9 15h6" />
    </svg>
  ),
  award: (
    <svg aria-hidden="true" className={iconClass} {...stroke}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8M8.5 13.5 7 22l5-3 5 3-1.5-8.5" />
    </svg>
  ),
};

type NavItem = {
  href: string;
  label: string;
  icon?: ReactNode;
  children?: { href: string; label: string; icon: ReactNode }[];
};

const navItems = [
  { href: "/", label: "Beranda", icon: ICONS.beranda },
  { href: "/articles", label: "Pusat Informasi", icon: ICONS.informasi },
  {
    href: "/program",
    label: "Program",
    icon: ICONS.program,
    children: [
      { href: "/program", label: "Semua Program", icon: CHILD_ICONS.list },
      { href: "/program/kelas-konsentrasi", label: "Kelas Konsentrasi", icon: CHILD_ICONS.book },
      { href: "/program/try-out-snbt", label: "Try Out SNBT", icon: CHILD_ICONS.pencil },
      { href: "/program/kelas-motivasi", label: "Kelas Motivasi", icon: CHILD_ICONS.bulb },
      { href: "/program/mini-job-fair", label: "Mini Job Fair", icon: CHILD_ICONS.briefcase },
      { href: "/program/seminar-bisnis", label: "Seminar Bisnis", icon: CHILD_ICONS.presentation },
    ],
  },
  {
    href: "/akses-cepat",
    label: "Menu",
    icon: ICONS.menu,
    children: [
      { href: "/konsentrasi/daftar", label: "Daftar Kelas Konsentrasi", icon: CHILD_ICONS.userPlus },
      { href: "/konsentrasi", label: "Cek Hasil Kelas Konsentrasi", icon: CHILD_ICONS.checkSquare },
      { href: "/tryout/daftar", label: "Daftar Try Out", icon: CHILD_ICONS.filePlus },
      { href: "/tryout/hasil", label: "Cek Hasil Try Out", icon: CHILD_ICONS.award },
    ],
  },
] satisfies NavItem[];

const menuPanelClass =
  "rounded-xl border border-white/15 bg-[linear-gradient(90deg,rgba(27,0,0,0.94)_6.25%,rgba(92,0,0,0.94)_50.48%,rgba(27,0,0,0.94)_100%)] p-2 shadow-xl backdrop-blur-xl";

export default function Navbar() {
  const pathname = usePathname();
  if (pathname === "/konsentrasi/daftar" || pathname === "/konsentrasi/[id]" || pathname.startsWith("/admin")) return null;
  const isExperimentalPage = pathname === "/experimental" || pathname === "/experimental/";
  return <Navigation key={pathname} isExperimentalPage={isExperimentalPage} />;
}

function Navigation({ isExperimentalPage }: { isExperimentalPage: boolean }) {
  const [isVisible, setIsVisible] = useState(!isExperimentalPage);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  useEffect(() => {
    if (!isExperimentalPage) return;

    const secondScene = document.getElementById("content");
    if (!secondScene) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 },
    );

    observer.observe(secondScene);
    return () => observer.disconnect();
  }, [isExperimentalPage]);

  const closeMenus = () => {
    setIsMenuOpen(false);
    setOpenDropdown(null);
  };

  return (
    <header
      aria-hidden={!isVisible}
      className={`fixed left-1/2 top-3 z-50 w-[calc(100%-16px)] max-w-full -translate-x-1/2 transition-[opacity,transform,visibility] duration-700 ease-out motion-reduce:transition-none md:top-5 md:max-w-7xl ${
        isVisible
          ? "visible translate-y-0 opacity-100"
          : "invisible -translate-y-6 opacity-0 pointer-events-none"
      }`}
    >
      <nav
        aria-label="Navigasi utama"
        className="relative flex h-[68px] w-full items-center justify-between border border-[#8f6868] bg-[linear-gradient(90deg,rgba(27,0,0,0.72)_6.25%,rgba(92,0,0,0.72)_50.48%,rgba(27,0,0,0.72)_100%)] px-3 backdrop-blur-[8px] md:h-[82px] md:px-8"
      >
        <Link
          href="/"
          onClick={closeMenus}
          className="inline-flex size-12 shrink-0 items-center justify-center md:size-14"
          aria-label="Excamp 27 - Beranda"
        >
          <Image
            src="/logo-excamp.webp"
            alt="Excamp 27"
            width={100}
            height={100}
            priority
            className="h-full object-contain"
          />
        </Link>

        {/* Desktop */}
        <div className="hidden items-center gap-6 md:flex">
          {navItems.map((item) =>
            item.children ? (
              <div key={item.href} className="relative">
                <button
                  type="button"
                  aria-expanded={openDropdown === item.href}
                  onClick={() => setOpenDropdown((current) => (current === item.href ? null : item.href))}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-white/90 transition hover:text-white"
                >
                  {item.icon}
                  <span>{item.label}</span>
                  <svg
                    aria-hidden="true"
                    className={`size-4 transition-transform ${openDropdown === item.href ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                  </svg>
                </button>
                {openDropdown === item.href && (
                  <div className={`absolute left-0 top-full z-10 mt-4 min-w-56 ${menuPanelClass}`}>
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={() => setOpenDropdown(null)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
                      >
                        {child.icon}
                        <span>{child.label}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenus}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-white/90 transition hover:text-white"
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            ),
          )}
        </div>

        <button
          type="button"
          aria-label={isMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
          onClick={() => {
            setIsMenuOpen((open) => !open);
            setOpenDropdown(null);
          }}
          className="inline-flex size-7 flex-col items-center justify-center gap-[4px] md:hidden"
        >
          <span className="h-[2px] w-[25px] rounded-full bg-white" />
          <span className="h-[2px] w-[25px] rounded-full bg-white" />
          <span className="h-[2px] w-[25px] rounded-full bg-white" />
        </button>

        {/* Mobile */}
        {isMenuOpen && (
          <div
            id="mobile-navigation"
            className={`absolute left-0 right-0 top-[calc(100%+8px)] flex flex-col gap-1 md:hidden ${menuPanelClass}`}
          >
            {navItems.map((item) =>
              item.children ? (
                <div key={item.href}>
                  <button
                    type="button"
                    aria-expanded={openDropdown === item.href}
                    onClick={() => setOpenDropdown((current) => (current === item.href ? null : item.href))}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium text-white/90 transition hover:bg-white/10"
                  >
                    <span className="inline-flex items-center gap-2">
                      {item.icon}
                      {item.label}
                    </span>
                    <svg
                      aria-hidden="true"
                      className={`size-4 transition-transform ${openDropdown === item.href ? "rotate-180" : ""}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  {openDropdown === item.href && (
                    <div className="ml-3 flex flex-col border-l border-white/20 pl-2">
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={closeMenus}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/75 transition hover:bg-white/10 hover:text-white"
                        >
                          {child.icon}
                          <span>{child.label}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeMenus}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white/90 transition hover:bg-white/10 hover:text-white"
                >
                  {item.icon}
                  {item.label}
                </Link>
              ),
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
