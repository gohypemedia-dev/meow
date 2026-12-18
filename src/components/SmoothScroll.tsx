'use client'

import { ReactLenis } from 'lenis/react'
import { usePathname } from 'next/navigation'

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  // The admin dashboard has its own scroll areas, dialogs and tables; keep native scrolling there.
  if (usePathname()?.startsWith('/dashboard')) {
    return <>{children}</>
  }

  return (
    <ReactLenis root>
      {children}
    </ReactLenis>
  )
}
