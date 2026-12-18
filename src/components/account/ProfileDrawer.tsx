"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, PawPrint, X } from "lucide-react";

import { ProfileContent } from "@/components/account/ProfileView";
import { useProfileDrawer } from "@/context/ProfileDrawerContext";

/**
 * The customer profile as a side panel, like the cart. Loads fresh data each
 * time it opens; signed-out visitors get a log-in prompt.
 */
export default function ProfileDrawer() {
  const { isOpen, state, closeProfile, reloadProfile } = useProfileDrawer();
  const [retrying, setRetrying] = useState(false);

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

          <div className="absolute inset-0 min-[480px]:left-auto flex items-center justify-center min-[480px]:justify-end p-3 pointer-events-none">
            <motion.aside
              aria-label="Your profile"
              initial={{ x: "110%", opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "110%", opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 280 }}
              className="pointer-events-auto relative flex h-[calc(100svh-1.5rem)] max-h-[880px] w-full max-w-[420px] flex-col overflow-hidden rounded-[36px] bg-[radial-gradient(120%_80%_at_50%_0%,#FFFFFF_0%,#FEF8EA_55%,#CFE5F8_100%)] text-black shadow-[0_25px_70px_rgba(0,0,0,0.3)] ring-1 ring-black/5"
            >
              <div data-lenis-prevent className="flex flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-3 [&>*]:shrink-0">
                {state.status === "ready" ? (
                  <ProfileContent profile={state.profile} variant="drawer" onChange={reloadProfile} onClose={closeProfile} />
                ) : state.status === "loading" ? (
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
                      <>
                        <h2 className="mt-5 font-heading text-2xl font-semibold">Your Meowganics profile</h2>
                        <p className="mt-2 max-w-[260px] text-sm text-white/65">
                          Log in to see your orders, paw points and your cat&apos;s details.
                        </p>
                        <div className="mt-6 grid w-full max-w-[300px] gap-2.5">
                          <Link
                            href="/login"
                            onClick={closeProfile}
                            className="flex h-12 items-center justify-center rounded-full bg-white font-heading text-sm font-semibold text-black hover:bg-white/90 transition"
                          >
                            Log in
                          </Link>
                          <Link
                            href="/signin"
                            onClick={closeProfile}
                            className="flex h-12 items-center justify-center rounded-full border border-white/70 font-heading text-sm font-semibold hover:bg-white hover:text-black transition"
                          >
                            Create account
                          </Link>
                        </div>
                      </>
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
            </motion.aside>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
