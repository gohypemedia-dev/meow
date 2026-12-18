"use client";

import React, { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BadgeCheck,
  Camera,
  Cat,
  ChevronLeft,
  Headset,
  LayoutDashboard,
  // House, (bottom bar)
  Loader2,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  PawPrint,
  Plus,
  // ShoppingBag, (bottom bar)
  Star,
  Trash2,
  X,
} from "lucide-react";

import { updateProfileAction } from "@/app/actions/account";
import { deletePetAction, savePetAction } from "@/app/actions/pets";
import type { AccountProfile, CustomerOrder, CustomerPet } from "@/lib/account";
// import CartIcon from "@/components/CartIcon"; (bottom bar)
// import { useCart } from "@/context/CartContext"; (bottom bar)
import { authClient } from "@/lib/auth-client";
import { usePageContent } from "@/lib/site-content-context";
import { PRODUCT_DETAILS_HREF, showProductIfOnHome } from "@/lib/show-product";
import { formatPrice } from "@/lib/useCleanBean";

export type { CustomerOrder, CustomerPet } from "@/lib/account";

/* ───────────────────────── Helpers ───────────────────────── */

/** 1 paw point for every ₹10 spent on confirmed or dispatched orders. */
const RUPEES_PER_POINT = 10;
const REWARD_TIERS = [
  { name: "Bronze", min: 0 },
  { name: "Silver", min: 500 },
  { name: "Gold", min: 1500 },
] as const;

function rewardsFor(orders: CustomerOrder[]) {
  const spent = orders
    .filter((order) => order.status === "CONFIRMED" || order.status === "FULFILLED")
    .reduce((sum, order) => sum + order.total, 0);
  const points = Math.floor(spent / RUPEES_PER_POINT);
  const tierIndex = REWARD_TIERS.reduce((found, tier, index) => (points >= tier.min ? index : found), 0);
  const tier = REWARD_TIERS[tierIndex];
  const next = REWARD_TIERS[tierIndex + 1];
  const progress = next ? (points - tier.min) / (next.min - tier.min) : 1;
  return { points, tier, next, progress: Math.max(0, Math.min(1, progress)) };
}

const STATUS_LABEL: Record<CustomerOrder["status"], string> = {
  PENDING: "In progress",
  CONFIRMED: "Confirmed",
  FULFILLED: "Dispatched",
  CANCELLED: "Cancelled",
};

function petAge(birthday: string | null) {
  if (!birthday) return null;
  const born = new Date(`${birthday}T00:00:00`);
  const now = new Date();
  let months = (now.getFullYear() - born.getFullYear()) * 12 + (now.getMonth() - born.getMonth());
  if (now.getDate() < born.getDate()) months -= 1;
  if (months < 0) return null;
  if (months < 12) return months <= 1 ? "Kitten (under 2 mo)" : `${months} months`;
  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? "year" : "years"}`;
}

function initials(name: string | null, email: string) {
  const source = (name || email).trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "M";
}

function compactCount(value: number) {
  return value >= 1000 ? `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}K` : String(value);
}

/* Brand palette: cream #FEF8EA, blue #A9D3F4 (light #CFE5F8, dark #8FBEE5), black #111111. */
const DARK_CARD =
  "bg-[linear-gradient(160deg,#3a3a3a_0%,#111111_38%,#050505_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_40px_rgba(17,17,17,0.35)]";
const LIGHT_CARD =
  "bg-[linear-gradient(150deg,#FFFFFF_0%,#FEF8EA_45%,#CFE5F8_100%)] border border-white/80 shadow-[inset_0_1px_0_#ffffff,0_12px_30px_rgba(17,17,17,0.12)]";
const GRAY_CARD =
  "bg-[linear-gradient(160deg,#A9D3F4_0%,#8FBEE5_55%,#5F96C4_100%)] border border-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_12px_30px_rgba(17,17,17,0.18)]";
const CHROME =
  "bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,#CFE5F8_28%,#8FBEE5_68%,#3E6F99_100%)] shadow-[0_10px_24px_rgba(17,17,17,0.35),inset_0_-4px_10px_rgba(17,17,17,0.25)]";

/* ───────────────────────── Modal shell ───────────────────────── */

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/45 backdrop-blur-sm sm:items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: "spring", damping: 26, stiffness: 300 }}
        onClick={(event) => event.stopPropagation()}
        className={`w-full max-w-[460px] max-h-[88svh] flex flex-col rounded-t-[32px] sm:rounded-[32px] ${LIGHT_CARD} text-black`}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <h2 className="font-heading text-lg font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-9 items-center justify-center rounded-full bg-black/10 hover:bg-black/15 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>
        <div data-lenis-prevent className="overflow-y-auto px-5 pb-6">
          {children}
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}

/* ───────────────────────── Profile photo ───────────────────────── */

/** Centre-crops and shrinks a photo to a 512px square WebP before upload. */
async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(512, side);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.88));
  if (blob) return blob;
  // Older Safari can't encode WebP.
  const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
  if (!jpeg) throw new Error("Could not process photo");
  return jpeg;
}

/** Sends a shrunk photo: the profile photo, or a cat's photo when `petId` is given. */
async function uploadPhoto(photo: Blob, petId?: string): Promise<string | null> {
  const body = new FormData();
  body.append("photo", photo, photo.type === "image/webp" ? "photo.webp" : "photo.jpg");
  if (petId) body.append("petId", petId);
  const response = await fetch("/api/account/avatar", { method: "POST", body });
  if (response.ok) return null;
  const result = (await response.json().catch(() => ({}))) as { error?: string };
  return result.error ?? "The photo couldn't be uploaded. Try again.";
}

/** Picks, shrinks and uploads a profile photo; `pick()` opens the file chooser. */
function usePhotoUpload(onUploaded: () => void) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const failed = await uploadPhoto(await shrinkPhoto(file));
      if (failed) {
        setError(failed);
        return;
      }
      onUploaded();
    } catch {
      setError("That photo couldn't be read. Try a different one.");
    } finally {
      setUploading(false);
    }
  };

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) void upload(file);
      }}
    />
  );

  return { input, uploading, error, pick: () => inputRef.current?.click() };
}

/* ───────────────────────── Profile form ───────────────────────── */

function ProfileForm({
  user,
  onDone,
  onChange,
}: {
  user: AccountProfile["user"];
  onDone: () => void;
  onChange: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const photo = usePhotoUpload(onChange);

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await updateProfileAction({ name, phone });
      if (!result.success) {
        setError(result.message);
        return;
      }
      onChange();
      onDone();
    });
  };

  return (
    <form onSubmit={save} className="space-y-3.5">
      {photo.input}
      <div className="flex items-center gap-4">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-full bg-[linear-gradient(160deg,#A9D3F4,#3E6F99)] ring-2 ring-white shadow">
          {user.image ? (
            <Image src={user.image} alt="" fill sizes="64px" className="object-cover" />
          ) : (
            <span className="flex size-full items-center justify-center font-heading text-xl font-bold text-white">
              {initials(user.name, user.email)}
            </span>
          )}
          {photo.uploading && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/45">
              <Loader2 className="size-5 animate-spin text-white" />
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={photo.pick}
          disabled={photo.uploading}
          className="flex h-10 items-center gap-2 rounded-full border border-black/15 bg-white/80 px-4 text-sm font-semibold hover:bg-white disabled:opacity-60 cursor-pointer"
        >
          <Camera className="size-4" />
          {photo.uploading ? "Uploading…" : user.image ? "Change photo" : "Add photo"}
        </button>
      </div>
      {photo.error && <p className="text-xs font-medium text-rose-700">{photo.error}</p>}

      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-black/60">Name</span>
        <input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={FIELD} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-black/60">Phone</span>
        <input
          type="tel"
          inputMode="tel"
          maxLength={20}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="e.g. 98765 43210"
          autoComplete="tel"
          className={FIELD}
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-black/60">Email</span>
        <input value={user.email} readOnly disabled className={`${FIELD} cursor-not-allowed text-black/50`} />
      </label>

      {error && <p className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs font-medium text-rose-700">{error}</p>}

      <button
        type="submit"
        disabled={isPending || photo.uploading}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-black font-heading text-sm font-bold text-white hover:bg-black/85 disabled:opacity-60 cursor-pointer"
      >
        {isPending && <Loader2 className="size-4 animate-spin" />}
        Save
      </button>
    </form>
  );
}

/* ───────────────────────── Pet form ───────────────────────── */

const FIELD =
  "w-full rounded-2xl border border-black/15 bg-white/80 px-3.5 py-2.5 text-sm outline-none focus:border-black/50";

function PetForm({ pet, onDone, onChange }: { pet: CustomerPet | null; onDone: () => void; onChange: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: pet?.name ?? "",
    breed: pet?.breed ?? "",
    gender: pet?.gender ?? null,
    birthday: pet?.birthday ?? "",
    weightKg: pet?.weightKg != null ? String(pet.weightKg) : "",
    notes: pet?.notes ?? "",
  });
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));
  const today = new Date().toISOString().slice(0, 10);

  // Chosen photo is shrunk now and uploaded after the details save (a new cat needs its id first).
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<{ blob: Blob; preview: string } | null>(null);
  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.preview);
  }, [photo]);
  const choosePhoto = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    try {
      const blob = await shrinkPhoto(file);
      setError(null);
      setPhoto({ blob, preview: URL.createObjectURL(blob) });
    } catch {
      setError("That photo couldn't be read. Try a different one.");
    }
  };
  const shownPhoto = photo?.preview ?? pet?.image ?? null;

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await savePetAction({ ...form, id: pet?.id });
      if (!result.success) {
        setError(result.message);
        return;
      }
      if (photo) {
        const failed = await uploadPhoto(photo.blob, result.id);
        if (failed) {
          onChange();
          setError(`Details saved, but ${failed.charAt(0).toLowerCase()}${failed.slice(1)}`);
          return;
        }
      }
      onChange();
      onDone();
    });
  };

  const remove = () => {
    if (!pet || !window.confirm(`Remove ${pet.name} from your profile?`)) return;
    setError(null);
    startTransition(async () => {
      const result = await deletePetAction({ id: pet.id });
      if (!result.success) {
        setError(result.message);
        return;
      }
      onChange();
      onDone();
    });
  };

  return (
    <form onSubmit={save} className="space-y-3.5">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void choosePhoto(file);
        }}
      />
      <div className="flex items-center gap-4">
        <div className={`relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-[20px] ${shownPhoto ? "" : CHROME}`}>
          {shownPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview
            <img src={shownPhoto} alt="" className="size-full object-cover" />
          ) : (
            <Cat className="size-8 text-black/80" strokeWidth={2.2} />
          )}
        </div>
        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          className="flex h-10 items-center gap-2 rounded-full border border-black/15 bg-white/80 px-4 text-sm font-semibold hover:bg-white cursor-pointer"
        >
          <Camera className="size-4" />
          {shownPhoto ? "Change photo" : "Add a photo"}
        </button>
      </div>
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-black/60">Name</span>
        <input required maxLength={60} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Mochi" className={FIELD} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-black/60">Breed</span>
        <input maxLength={80} value={form.breed} onChange={(e) => set("breed", e.target.value)} placeholder="e.g. Persian, Indie" className={FIELD} />
      </label>
      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-black/60">Gender</span>
        <div className="grid grid-cols-2 gap-2">
          {(["FEMALE", "MALE"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => set("gender", form.gender === value ? null : value)}
              className={`rounded-2xl border px-3 py-2.5 text-sm font-semibold transition cursor-pointer ${
                form.gender === value ? "border-black bg-black text-white" : "border-black/15 bg-white/80 hover:border-black/40"
              }`}
            >
              {value === "FEMALE" ? "Girl" : "Boy"}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-black/60">Birthday</span>
          <input type="date" max={today} value={form.birthday} onChange={(e) => set("birthday", e.target.value)} className={FIELD} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-black/60">Weight (kg)</span>
          <input type="number" inputMode="decimal" min="0.1" max="49.9" step="0.1" value={form.weightKg} onChange={(e) => set("weightKg", e.target.value)} placeholder="4.5" className={FIELD} />
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-black/60">Notes</span>
        <textarea rows={3} maxLength={500} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Diet, health, litter habits…" className={`${FIELD} resize-none`} />
      </label>

      {error && <p className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2 text-xs font-medium text-rose-700">{error}</p>}

      <div className="flex items-center gap-2 pt-1">
        {pet && (
          <button
            type="button"
            onClick={remove}
            disabled={isPending}
            aria-label={`Remove ${pet.name}`}
            className="flex size-12 shrink-0 items-center justify-center rounded-full border border-black/15 bg-white/70 text-rose-600 hover:bg-white disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="size-4" />
          </button>
        )}
        <button
          type="submit"
          disabled={isPending}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-black font-heading text-sm font-bold text-white hover:bg-black/85 disabled:opacity-60 cursor-pointer"
        >
          {isPending && <Loader2 className="size-4 animate-spin" />}
          {pet ? "Save details" : "Add my cat"}
        </button>
      </div>
    </form>
  );
}

/* ───────────────────────── Profile ───────────────────────── */

/**
 * The profile cards. `variant="page"` is /account; `variant="drawer"` is the
 * side panel opened from the header's profile icon.
 */
export function ProfileContent({
  profile,
  variant,
  onChange,
  onClose,
}: {
  profile: AccountProfile;
  variant: "page" | "drawer";
  /** Called after something changes (pet saved, signed out) so the data reloads. */
  onChange: () => void;
  /** Drawer only: closes the panel (also used when following a link). */
  onClose?: () => void;
}) {
  const { user, orders, pets } = profile;
  const router = useRouter();
  const inDrawer = variant === "drawer";
  // const { openCart, totalItems } = useCart(); (bottom bar)
  const contact = usePageContent("contactPage");
  const whatsapp = contact.text("phone", "number").replace(/\D/g, "");

  const [sheet, setSheet] = useState<null | { kind: "orders" } | { kind: "profile" } | { kind: "pet"; pet: CustomerPet | null }>(null);
  const headerPhoto = usePhotoUpload(onChange);
  const [activePetId, setActivePetId] = useState<string | null>(pets[0]?.id ?? null);
  const [signingOut, setSigningOut] = useState(false);

  const pet = pets.find((entry) => entry.id === activePetId) ?? pets[0] ?? null;
  const latest = orders[0];
  const rewards = rewardsFor(orders);
  const memberYear = new Date(user.memberSince).getFullYear();
  const displayName = user.name?.trim() || user.email.split("@")[0];
  const tagline = pets.length > 0 ? ["Cat parent", ...pets.slice(0, 2).map((entry) => entry.name)] : ["Cat parent", `Since ${memberYear}`];

  const signOut = async () => {
    setSigningOut(true);
    try {
      await authClient.signOut();
      if (inDrawer) {
        setSigningOut(false);
        onChange();
        router.refresh();
      } else {
        router.replace("/");
        router.refresh();
      }
    } catch {
      setSigningOut(false);
      window.alert("Could not sign out. Please try again.");
    }
  };

  const petFacts = pet
    ? [
        pet.breed,
        pet.gender === "FEMALE" ? "Girl" : pet.gender === "MALE" ? "Boy" : null,
        petAge(pet.birthday),
        pet.weightKg != null ? `${pet.weightKg} kg` : null,
      ].filter((fact): fact is string => Boolean(fact))
    : [];

  return (
    <>
        {/* ── Profile card ── */}
        <section className={`relative overflow-hidden rounded-[36px] px-5 text-white ${inDrawer ? "pt-4 pb-5" : "pt-5 pb-6"} ${DARK_CARD}`}>
          <div className="flex items-center justify-between">
            {inDrawer ? (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close profile"
                className="flex size-10 items-center justify-center rounded-full border border-white/30 bg-white/5 hover:bg-white/15 transition cursor-pointer"
              >
                <X className="size-5" />
              </button>
            ) : (
              <Link
                href="/"
                aria-label="Back to the shop"
                className="flex size-10 items-center justify-center rounded-full border border-white/30 bg-white/5 hover:bg-white/15 transition"
              >
                <ChevronLeft className="size-5" />
              </Link>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={signOut}
                disabled={signingOut}
                aria-label="Sign out"
                title="Sign out"
                className="flex size-10 items-center justify-center rounded-full border border-white/30 bg-white/5 hover:bg-white/15 transition disabled:opacity-50 cursor-pointer"
              >
                {signingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
              </button>
            </div>
          </div>

          <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="text-center">
              <p className="font-heading text-2xl font-semibold leading-none">{compactCount(orders.length)}</p>
              <p className="mt-1 text-xs text-white/60">{orders.length === 1 ? "order" : "orders"}</p>
            </div>
            <div className={`relative rounded-full bg-white p-[5px] shadow-[0_12px_30px_rgba(0,0,0,0.45)] ${inDrawer ? "size-24" : "size-32 sm:size-36"}`}>
              <div className="relative size-full overflow-hidden rounded-full bg-[linear-gradient(160deg,#A9D3F4,#3E6F99)]">
                {user.image ? (
                  <Image src={user.image} alt={displayName} fill sizes="144px" className="object-cover grayscale-[15%]" />
                ) : (
                  <span className={`flex size-full items-center justify-center font-heading font-bold text-white ${inDrawer ? "text-3xl" : "text-4xl"}`}>
                    {initials(user.name, user.email)}
                  </span>
                )}
                {headerPhoto.uploading && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/50">
                    <Loader2 className="size-6 animate-spin text-white" aria-label="Uploading photo" />
                  </span>
                )}
              </div>
              {headerPhoto.input}
              <button
                type="button"
                onClick={headerPhoto.pick}
                disabled={headerPhoto.uploading}
                aria-label={user.image ? "Change profile photo" : "Add profile photo"}
                title={user.image ? "Change photo" : "Add photo"}
                className="absolute -bottom-0.5 -right-0.5 flex size-8 items-center justify-center rounded-full bg-white text-black shadow-[0_4px_12px_rgba(0,0,0,0.35)] ring-[3px] ring-[#111] transition hover:scale-105 disabled:opacity-60 cursor-pointer"
              >
                <Camera className="size-4" strokeWidth={2.2} />
              </button>
            </div>
            <div className="text-center">
              <p className="font-heading text-2xl font-semibold leading-none">{compactCount(rewards.points)}</p>
              <p className="mt-1 text-xs text-white/60">paw points</p>
            </div>
          </div>

          <h1 className="mt-3 flex items-center justify-center gap-1.5 text-center font-heading text-xl font-semibold">
            <span className="truncate">{displayName}</span>
            {user.verified && <BadgeCheck className="size-5 shrink-0 fill-[#A9D3F4] text-black" aria-label="Verified" />}
            <button
              type="button"
              onClick={() => setSheet({ kind: "profile" })}
              aria-label="Edit your details"
              title="Edit your details"
              className="ml-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white cursor-pointer"
            >
              <Pencil className="size-3.5" />
            </button>
          </h1>
          {headerPhoto.error && <p className="mt-1 text-center text-xs text-rose-300">{headerPhoto.error}</p>}
          <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-xs text-white/55">
            {tagline.map((item, index) => (
              <React.Fragment key={`${item}-${index}`}>
                {index > 0 && <span className="text-white/30">|</span>}
                <span>{item}</span>
              </React.Fragment>
            ))}
          </p>

          <div className={`grid grid-cols-2 gap-3 ${inDrawer ? "mt-4" : "mt-5"}`}>
            <Link
              href="/contact-us"
              onClick={onClose}
              className={`flex items-center justify-center gap-2 rounded-full border border-white/70 font-heading text-sm font-semibold hover:bg-white hover:text-black transition ${inDrawer ? "h-11" : "h-12"}`}
            >
              <Headset className="size-4" />
              Support
            </Link>
            <a
              href={whatsapp ? `https://wa.me/${whatsapp}` : "/contact-us"}
              target={whatsapp ? "_blank" : undefined}
              rel="noreferrer"
              className={`flex items-center justify-center gap-2 rounded-full border border-white/70 font-heading text-sm font-semibold hover:bg-white hover:text-black transition ${inDrawer ? "h-11" : "h-12"}`}
            >
              <MessageCircle className="size-4" />
              Messages
            </a>
          </div>

          {/* Admins and staff: straight to the dashboard. */}
          {user.isStaff && (
            <Link
              href="/dashboard"
              onClick={onClose}
              className={`mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-white font-heading text-sm font-semibold text-black shadow-[0_6px_16px_rgba(0,0,0,0.3)] transition hover:bg-white/90 ${inDrawer ? "h-11" : "h-12"}`}
            >
              <LayoutDashboard className="size-4" />
              Open dashboard
            </Link>
          )}
        </section>

        {/* ── Orders + Rewards ── */}
        <div className="grid grid-cols-2 gap-3">
          <section className={`flex flex-col rounded-[30px] p-4 ${LIGHT_CARD}`}>
            <div className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-full bg-black text-white shadow">
                <Package className="size-4" />
              </span>
              <h2 className="font-heading text-base font-semibold">Orders</h2>
            </div>
            {latest ? (
              <div className="mt-3 flex-1 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-black/45">Latest</p>
                <p className="font-heading text-lg font-semibold leading-tight">{latest.reference}</p>
                <p className="mt-1 text-xs text-black/60">
                  {STATUS_LABEL[latest.status]} · {formatPrice(latest.total)}
                </p>
              </div>
            ) : (
              <p className="mt-3 flex-1 text-center text-xs leading-relaxed text-black/60">
                No orders yet. Your first bag of Clean Bean is a tap away.
              </p>
            )}
            {latest ? (
              <button
                type="button"
                onClick={() => setSheet({ kind: "orders" })}
                className="mt-3 h-11 w-full rounded-full bg-black font-heading text-sm font-semibold text-white shadow-[0_6px_16px_rgba(0,0,0,0.3)] hover:bg-black/85 transition cursor-pointer"
              >
                View orders
              </button>
            ) : (
              <Link
                href={PRODUCT_DETAILS_HREF}
                onClick={() => {
                  onClose?.();
                  showProductIfOnHome();
                }}
                className="mt-3 flex h-11 w-full items-center justify-center rounded-full bg-black font-heading text-sm font-semibold text-white shadow-[0_6px_16px_rgba(0,0,0,0.3)] hover:bg-black/85 transition"
              >
                Shop now
              </Link>
            )}
          </section>

          <section className={`flex flex-col items-center justify-between rounded-[30px] p-4 text-white ${GRAY_CARD}`}>
            <h2 className="self-start font-heading text-base font-semibold text-white drop-shadow">Rewards</h2>
            <div className={`mt-2 flex items-center justify-center rounded-full ${inDrawer ? "size-20" : "size-24"} ${CHROME}`}>
              <PawPrint className={`fill-black/85 text-black/85 ${inDrawer ? "size-9" : "size-11"}`} />
            </div>
            <div className="mt-3 flex items-center gap-1.5 rounded-full bg-black/80 px-3 py-1.5 text-xs font-semibold shadow">
              <Star className="size-3 fill-white" />
              {rewards.tier.name} · {rewards.points} pts
            </div>
            <div className="mt-2.5 w-full">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/25">
                <div className="h-full rounded-full bg-white" style={{ width: `${rewards.progress * 100}%` }} />
              </div>
              <p className="mt-1.5 text-center text-[10px] font-medium text-white/85">
                {rewards.next ? `${rewards.next.min - rewards.points} pts to ${rewards.next.name}` : "Top tier reached"}
              </p>
            </div>
          </section>
        </div>

        {/* ── Pet details ── */}
        <section className={`rounded-[30px] p-4 ${LIGHT_CARD}`}>
          {pets.length > 1 && (
            <div className="mb-3 flex gap-1.5 overflow-x-auto" data-lenis-prevent>
              {pets.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setActivePetId(entry.id)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    entry.id === pet?.id ? "bg-black text-white" : "bg-black/10 text-black/70 hover:bg-black/15"
                  }`}
                >
                  {entry.name}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-3">
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-black/60">
                <PawPrint className="size-3.5" />
                {pet ? "My cat" : "Pet details"}
              </p>
              {pet ? (
                <>
                  <h2 className="mt-2 truncate font-heading text-2xl font-semibold leading-tight">{pet.name}</h2>
                  {petFacts.length > 0 ? (
                    <p className="mt-1 text-sm leading-snug text-black/65">{petFacts.join(" · ")}</p>
                  ) : (
                    <p className="mt-1 text-sm text-black/50">Add breed, age and weight.</p>
                  )}
                  {pet.notes && <p className="mt-1.5 line-clamp-2 text-xs text-black/50">{pet.notes}</p>}
                </>
              ) : (
                <>
                  <h2 className="mt-2 font-heading text-xl font-semibold leading-tight">Tell us about your cat</h2>
                  <p className="mt-1 text-sm leading-snug text-black/60">Name, breed, age and weight, all in one place.</p>
                </>
              )}
              <div className="mt-auto flex items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setSheet({ kind: "pet", pet })}
                  className="flex items-center gap-1.5 text-sm font-semibold text-black hover:underline cursor-pointer"
                >
                  {pet ? <Pencil className="size-3.5" /> : <Plus className="size-4" />}
                  {pet ? "Edit details" : "Add your cat"}
                </button>
                {pet && (
                  <button
                    type="button"
                    onClick={() => setSheet({ kind: "pet", pet: null })}
                    className="flex items-center gap-1 text-xs font-semibold text-black/55 hover:text-black cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    Add another
                  </button>
                )}
              </div>
            </div>
            {pet?.image ? (
              <div className="relative w-[42%] shrink-0 overflow-hidden rounded-[24px] aspect-[5/4] shadow-[0_8px_20px_rgba(62,111,153,0.25)] ring-1 ring-black/5">
                <Image src={pet.image} alt={pet.name} fill sizes="180px" className="object-cover" />
              </div>
            ) : (
              // Default tile until a photo is added.
              <div className={`flex w-[42%] shrink-0 items-center justify-center rounded-[24px] p-3 aspect-[5/4] ${GRAY_CARD}`}>
                <div className={`flex size-20 items-center justify-center rounded-[22px] rotate-[-6deg] ${CHROME}`}>
                  <Cat className="size-10 text-black/85" strokeWidth={2.2} />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── Bottom bar: hidden for now. To bring it back, remove this comment wrapper
             and uncomment House, ShoppingBag, CartIcon and useCart above.
        <nav
          aria-label="Profile navigation"
          className="relative z-40 mx-auto mt-auto flex w-fit items-center gap-2.5 rounded-full bg-[linear-gradient(180deg,#3c3c3c,#0f0f0f)] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_14px_30px_rgba(0,0,0,0.4)]"
        >
          {[
            { label: "Home", href: "/", icon: <House className="size-5" /> },
            { label: "Shop", href: PRODUCT_DETAILS_HREF, icon: <ShoppingBag className="size-5" /> },
          ].map((item) => (
            <Link
              key={item.label}
              href={item.href}
              aria-label={item.label}
              className="flex size-12 items-center justify-center rounded-full bg-[linear-gradient(180deg,#d6d6d6,#8a8a8a)] text-black shadow-[inset_0_1px_0_#fff] hover:brightness-110 transition"
            >
              {item.icon}
            </Link>
          ))}
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open cart with ${totalItems} items`}
            className="relative flex size-12 items-center justify-center rounded-full bg-[linear-gradient(180deg,#d6d6d6,#8a8a8a)] text-black shadow-[inset_0_1px_0_#fff] hover:brightness-110 transition cursor-pointer"
          >
            <CartIcon className="size-5" />
            {totalItems > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-black shadow">
                {totalItems}
              </span>
            )}
          </button>
          <span
            aria-current="page"
            aria-label="Profile"
            className="flex size-12 items-center justify-center rounded-full bg-[linear-gradient(180deg,#ffffff,#bdbdbd)] text-black ring-2 ring-white/80 shadow-[0_0_18px_rgba(255,255,255,0.35)]"
          >
            <PawPrint className="size-5" />
          </span>
        </nav>
        */}

      {/* ── Sheets ── */}
      <AnimatePresence>
        {sheet?.kind === "orders" && (
          <Sheet key="orders" title="Your orders" onClose={() => setSheet(null)}>
            <ul className="space-y-2.5">
              {orders.map((order) => (
                <li key={order.id} className="rounded-3xl border border-black/10 bg-white/75 p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-heading font-semibold">{order.reference}</p>
                      <p className="text-xs text-black/55">
                        {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        order.status === "CANCELLED" ? "bg-rose-100 text-rose-700" : order.status === "FULFILLED" ? "bg-black text-white" : "bg-black/10 text-black/75"
                      }`}
                    >
                      {STATUS_LABEL[order.status]}
                    </span>
                  </div>
                  <ul className="mt-2 space-y-0.5 text-xs text-black/65">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-3">
                        <span className="truncate">
                          {item.quantity} × {item.title}
                        </span>
                        <span className="shrink-0">{formatPrice(item.total)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2.5 flex items-center justify-between border-t border-black/10 pt-2.5">
                    <span className="text-sm font-semibold">{formatPrice(order.total)}</span>
                    <Link
                      href={`/track-order?order=${order.number}&email=${encodeURIComponent(user.email)}`}
                      onClick={() => {
                        setSheet(null);
                        onClose?.();
                      }}
                      className="rounded-full bg-black px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-black/85"
                    >
                      Track
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </Sheet>
        )}
        {sheet?.kind === "profile" && (
          <Sheet key="profile" title="Edit profile" onClose={() => setSheet(null)}>
            <ProfileForm user={user} onDone={() => setSheet(null)} onChange={onChange} />
          </Sheet>
        )}
        {sheet?.kind === "pet" && (
          <Sheet key="pet" title={sheet.pet ? `Edit ${sheet.pet.name}` : "Add your cat"} onClose={() => setSheet(null)}>
            <PetForm pet={sheet.pet} onDone={() => setSheet(null)} onChange={onChange} />
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}

/** /account: the profile as a full page. */
export function ProfileView(profile: AccountProfile) {
  const router = useRouter();
  return (
    <main className="flex min-h-svh w-full flex-col bg-[radial-gradient(120%_80%_at_50%_0%,#FFFFFF_0%,#FEF8EA_55%,#CFE5F8_100%)] px-3 pt-3 pb-6 sm:py-8 text-black">
      <div className="mx-auto flex w-full max-w-[460px] flex-1 flex-col gap-3 pb-1">
        <ProfileContent profile={profile} variant="page" onChange={() => router.refresh()} />
      </div>
    </main>
  );
}
