"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

import type { AccountProfile } from "@/lib/account";

export type ProfileLoadState =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "error"; message: string }
  | { status: "ready"; profile: AccountProfile };

type ProfileDrawerState = {
  isOpen: boolean;
  state: ProfileLoadState;
  /** Opens the side panel and loads fresh profile data. */
  openProfile: () => void;
  closeProfile: () => void;
  /** Reloads the data (after saving a pet, signing out…). */
  reloadProfile: () => Promise<void>;
};

const ProfileDrawerContext = createContext<ProfileDrawerState | null>(null);

/** The profile side panel (opened from the header's profile icon) and its data. */
export function ProfileDrawerProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [state, setState] = useState<ProfileLoadState>({ status: "loading" });

  const reloadProfile = useCallback(async () => {
    try {
      const response = await fetch("/api/account/profile", { cache: "no-store" });
      if (response.status === 401) {
        setState({ status: "signedOut" });
        return;
      }
      const body = await response.json();
      if (!response.ok) {
        setState({ status: "error", message: body.error ?? "Your profile couldn't be loaded." });
        return;
      }
      setState({ status: "ready", profile: { user: body.user, orders: body.orders, pets: body.pets } });
    } catch {
      setState({ status: "error", message: "Your profile couldn't be loaded. Check your connection." });
    }
  }, []);

  const openProfile = useCallback(() => {
    setIsOpen(true);
    void reloadProfile();
  }, [reloadProfile]);
  const closeProfile = useCallback(() => setIsOpen(false), []);

  const value = useMemo(
    () => ({ isOpen, state, openProfile, closeProfile, reloadProfile }),
    [isOpen, state, openProfile, closeProfile, reloadProfile]
  );
  return <ProfileDrawerContext.Provider value={value}>{children}</ProfileDrawerContext.Provider>;
}

export function useProfileDrawer() {
  const context = useContext(ProfileDrawerContext);
  if (!context) throw new Error("useProfileDrawer must be used within a ProfileDrawerProvider");
  return context;
}
