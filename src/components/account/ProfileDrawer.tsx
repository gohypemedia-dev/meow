"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, PawPrint, X } from "lucide-react";

import { ProfileContent } from "@/components/account/ProfileView";
import { useProfileDrawer } from "@/context/ProfileDrawerContext";

/**
 * The customer profile as a side panel, like the cart. Loads fresh data each
 * time it opens; signed-out visitors are sent to the login page.
 */
export default function ProfileDrawer() {
  const { isOpen, state, closeProfile, reloadProfile } = useProfileDrawer();
  const pathname = usePathname();
  const loginHref = pathname && pathname !== "/" ? `/login?next=${encodeURIComponent(pathname)}` : "/login";
  const [retrying, setRetrying] = useState(false);
  const router = useRouter();

  // Session expired or never existed: use the real login page, not a prompt here.
  useEffect(() => {
    if (!isOpen || state.status !== "signedOut") return;
    closeProfile();
    router.push(loginHref);
  }, [isOpen, state.status, closeProfile, router, loginHref]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      // Let an open order/pet sheet handle Escape first.
      if (event.key === "Escape" && !document.querySelector('[role="dialog"][aria-modal="true"]')) closeProfile();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, closeProfile]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[990] overflow-hidden">
          {/* Backdrop, same frosted look as the cart */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeProfile}
            className="absolute inset-0 bg-white/45 backdrop-blur-xl"
          />

          <div className="absolute inset-0 min-[480px]:left-auto flex items-center justify-center min-[480px]:justify-end p-3 lg:p-6 pointer-events-none">
            <motion.aside
              aria-label="Your profile"
              initial={{ x: "110%", opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "110%", opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="pointer-events-auto relative flex max-h-[calc(100svh-1.5rem)] w-full max-w-[440px] flex-col overflow-hidden rounded-[36px] lg:max-h-[calc(100svh-3rem)] lg:max-w-[440px] lg:rounded-[38px] bg-[radial-gradient(120%_80%_at_50%_0%,#FFFFFF_0%,#FEF8EA_55%,#CFE5F8_100%)] text-black shadow-[0_25px_70px_rgba(0,0,0,0.3)] ring-1 ring-black/5"
            >
              {state.status === "ready" ? (
                <FitToScreen>
                  <ProfileContent profile={state.profile} variant="drawer" onChange={reloadProfile} onClose={closeProfile} />
                </FitToScreen>
              ) : (
              <div className="flex min-h-[min(520px,calc(100svh-1.5rem))] flex-1 flex-col gap-3 p-3 [&>*]:shrink-0">
                {state.status === "loading" ? (
                  <div className="flex flex-1 items-center justify-center">
                    <Loader2 className="size-6 animate-spin text-black/40" aria-label="Loading your profile" />
                  </div>
                ) : (
                  <div className="relative flex flex-1 flex-col items-center justify-center rounded-[30px] bg-[linear-gradient(160deg,#3a3a3a_0%,#111111_38%,#050505_100%)] px-6 py-10 text-center text-white">
                    <button
                      type="button"
                      onClick={closeProfile}
                      aria-label="Close profile"
                      className="absolute left-4 top-4 flex size-10 items-center justify-center rounded-full border border-white/30 bg-white/5 hover:bg-white/15 transition cursor-pointer"
                    >
                      <X className="size-5" />
                    </button>
                    <div className="flex size-24 items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,#CFE5F8_28%,#8FBEE5_68%,#3E6F99_100%)] shadow-[0_10px_24px_rgba(0,0,0,0.35)]">
                      <PawPrint className="size-11 fill-black/85 text-black/85" />
                    </div>
                    {state.status === "signedOut" ? (
                      <Loader2 className="mt-5 size-6 animate-spin text-white/60" aria-label="Opening the login page" />
                    ) : (
                      <>
                        <p className="mt-5 max-w-[260px] text-sm text-white/75">{state.message}</p>
                        <button
                          type="button"
                          onClick={() => {
                            setRetrying(true);
                            void reloadProfile().finally(() => setRetrying(false));
                          }}
                          disabled={retrying}
                          className="mt-5 h-11 rounded-full bg-white px-6 font-heading text-sm font-semibold text-black hover:bg-white/90 cursor-pointer"
                        >
                          {retrying ? "Loading…" : "Try again"}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
              )}
            </motion.aside>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}

/**
 * Shows the whole profile without scrolling: the panel is as tall as its
 * content, and on screens too short for that the content is zoomed down to fit.
 * CSS `zoom` (unlike transform: scale) re-lays out at the smaller size, so
 * borders and text stay sharp instead of blurring.
 */
export function FitToScreen({ children }: { children: React.ReactNode }) {
  const innerRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(1);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;

    const measure = () => {
      // Measure at full size with zoom briefly removed (no paint happens in between).
      // Deriving it from the zoomed height loops: zoom changes the width, text
      // re-wraps, the height changes, zoom changes again… which made it shake.
      const previous = inner.style.zoom;
      inner.style.zoom = "1";
      const natural = inner.getBoundingClientRect().height;
      inner.style.zoom = previous;
      if (!natural) return;
      const edge = window.innerWidth >= 1024 ? 48 : 24; // panel's gap to the screen (lg:p-6 / p-3)
      const next = Math.min(1, (window.innerHeight - edge) / natural);
      if (Math.abs(next - zoomRef.current) < 0.005) return;
      zoomRef.current = next;
      setZoom(next);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(inner);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <div ref={innerRef} className="flex flex-col gap-3 p-3 [&>*]:shrink-0" style={zoom < 1 ? { zoom } : undefined}>
      {children}
    </div>
  );
}
