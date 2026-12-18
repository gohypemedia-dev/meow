"use client"

import { useEffect } from "react"

/**
 * Adds the dashboard theme to <body> while a dashboard page is mounted, so
 * dialogs, menus and toasts (rendered in portals outside the layout) match.
 */
export function AdminThemeBody() {
  useEffect(() => {
    document.body.classList.add("admin-theme")
    return () => document.body.classList.remove("admin-theme")
  }, [])

  return null
}
