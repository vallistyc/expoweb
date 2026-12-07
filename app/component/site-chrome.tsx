'use client'

import { createContext, useCallback, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import Navbar from './navbar'
import Footer from '../Footer'

type ChromeValue = { hideChrome: (hidden: boolean) => void }
const ChromeContext = createContext<ChromeValue>({ hideChrome: () => {} })

// Hook untuk menyembunyikan/menampilkan Navbar & Footer dari dalam halaman.
// Dipakai mis. oleh hasil /konsentrasi agar tampil sebagai layar penuh tanpa chrome.
export function useHideChrome() {
  return useContext(ChromeContext)
}

export default function SiteChrome({ children }: { children: ReactNode }) {
  const [hiddenByPage, setHiddenByPage] = useState(false)
  const hideChrome = useCallback((hidden: boolean) => setHiddenByPage(hidden), [])

  return (
    <ChromeContext.Provider value={{ hideChrome }}>
      {!hiddenByPage && <Navbar />}
      {children}
      {!hiddenByPage && <Footer />}
    </ChromeContext.Provider>
  )
}
