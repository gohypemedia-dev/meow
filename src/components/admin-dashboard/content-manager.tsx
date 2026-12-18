"use client"

import { useRef, useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowDown, ArrowUp, ExternalLink, ImageIcon, LayoutTemplate, Loader2, Package, Plus, RotateCcw, TicketPercent, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"

import { isVideoMedia } from "@/lib/banner-media"
import { PAGE_DEFS, PAGE_KEYS, resolvePage, type PageDef, type PageKey, type StoredPageContent } from "@/lib/page-content"

import { resetSiteContentAction, saveSiteContentAction } from "@/app/actions/site-content"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import type { SiteContentAdminView } from "@/lib/server/dal/site-content"
import {
  DEFAULT_SITE_CONTENT,
  policyBlocksToText,
  policyTextToBlocks,
  POLICY_KEYS,
  POLICY_PATHS,
  SITE_CONTENT_LABELS,
  type PolicyContent,
  type SiteContent,
  type SiteContentKey,
} from "@/lib/site-content"

/* ───────────────────────── Shared bits ───────────────────────── */

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-black/75">{label}</Label>
      {children}
      {hint ? <p className="text-[11px] text-black/50">{hint}</p> : null}
    </div>
  )
}

function ListControls({
  index,
  count,
  onMove,
  onRemove,
}: {
  index: number
  count: number
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
}) {
  return (
    <div className="flex items-center gap-1">
      <Button type="button" variant="outline" size="icon" className="size-7" disabled={index === 0} onClick={() => onMove(index, index - 1)} aria-label="Move up">
        <ArrowUp className="size-3.5" />
      </Button>
      <Button type="button" variant="outline" size="icon" className="size-7" disabled={index === count - 1} onClick={() => onMove(index, index + 1)} aria-label="Move down">
        <ArrowDown className="size-3.5" />
      </Button>
      <Button type="button" variant="outline" size="icon" className="size-7 text-red-600" onClick={() => onRemove(index)} aria-label="Remove">
        <Trash2 className="size-3.5" />
      </Button>
    </div>
  )
}

function move<T>(items: T[], from: number, to: number) {
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

async function uploadImage(file: File): Promise<string> {
  const presign = await fetch("/api/uploads/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filename: file.name, contentType: file.type, size: file.size, scope: "banner" }),
  })
  if (!presign.ok) {
    const body = (await presign.json().catch(() => ({}))) as { error?: string }
    throw new Error(body.error ?? "Upload could not start.")
  }
  const { uploadUrl, publicUrl } = (await presign.json()) as { uploadUrl: string; publicUrl: string }
  const put = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file })
  if (!put.ok) throw new Error("The image could not be uploaded.")
  return publicUrl
}

function ImageField({
  value,
  onChange,
  label = "Image",
  allowVideo = false,
}: {
  value: string
  onChange: (value: string) => void
  label?: string
  /** Also accept MP4 / WebM (up to 50 MB). */
  allowVideo?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  async function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    setUploading(true)
    try {
      onChange(await uploadImage(file))
      toast.success("Image uploaded.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.")
    } finally {
      setUploading(false)
    }
  }

  return (
    <Field
      label={label}
      hint={allowVideo ? "Paste a path or URL, or upload a JPG, PNG, WebP, AVIF, MP4 or WebM (video up to 50 MB)." : "Paste a path or URL, or upload a JPG, PNG, WebP or AVIF."}
    >
      <div className="flex items-center gap-2">
        <div className="size-12 shrink-0 overflow-hidden rounded-md border border-black/10 bg-black/[0.03]">
          {value && isVideoMedia(value) ? (
            <video src={value} muted playsInline preload="metadata" className="size-full object-cover" />
          ) : value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="size-full object-cover" />
          ) : (
            <ImageIcon className="m-3 size-6 text-black/30" />
          )}
        </div>
        <Input value={value} onChange={(event) => onChange(event.target.value)} placeholder="/images/home/hero-1.jpg" />
        <input ref={inputRef} type="file" accept={allowVideo ? "image/png,image/jpeg,image/webp,image/avif,video/mp4,video/webm" : "image/png,image/jpeg,image/webp,image/avif"} className="hidden" onChange={pick} />
        <Button type="button" variant="outline" className="h-9 shrink-0" onClick={() => inputRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
          Upload
        </Button>
      </div>
    </Field>
  )
}

/* ───────────────────────── Section editors ───────────────────────── */

function PageSectionsEditor({
  pageKey,
  value,
  onChange,
}: {
  pageKey: PageKey
  value: StoredPageContent
  onChange: (value: StoredPageContent) => void
}) {
  const def: PageDef = PAGE_DEFS[pageKey]
  const page = resolvePage(pageKey, value)
  const setSection = (sectionId: string, patch: { visible?: boolean; field?: [string, string] }) => {
    const current = value.sections[sectionId] ?? {}
    onChange({
      sections: {
        ...value.sections,
        [sectionId]: {
          ...current,
          ...(patch.visible !== undefined ? { visible: patch.visible } : {}),
          ...(patch.field ? { fields: { ...current.fields, [patch.field[0]]: patch.field[1] } } : {}),
        },
      },
    })
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-black/55">{def.description} Sections switched off are hidden on the site; their text is kept for later.</p>
      {def.sections.map((section) => {
        const visible = page.show(section.id)
        return (
          <div key={section.id} className={`rounded-lg border p-3 ${visible ? "border-black/10" : "border-dashed border-black/15 bg-black/[0.02]"}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-black/80">{section.label}</p>
                {section.hint ? <p className="mt-0.5 text-[11px] text-black/50">{section.hint}</p> : null}
              </div>
              {section.hideable ? (
                <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs text-black/60">
                  <input
                    type="checkbox"
                    className="size-4 accent-black"
                    checked={visible}
                    onChange={(e) => setSection(section.id, { visible: e.target.checked })}
                  />
                  {visible ? "Shown" : "Hidden"}
                </label>
              ) : (
                <span className="shrink-0 text-[11px] text-black/40">Always shown</span>
              )}
            </div>
            {visible && section.fields.length > 0 ? (
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {section.fields.map((field) => {
                  const current = page.text(section.id, field.id)
                  const set = (next: string) => setSection(section.id, { field: [field.id, next] })
                  if (field.kind === "image") {
                    return <ImageField key={field.id} label={field.label} value={current} onChange={set} />
                  }
                  return (
                    <Field key={field.id} label={field.label} hint={field.hint}>
                      {field.kind === "textarea" ? (
                        <Textarea rows={3} value={current} onChange={(e) => set(e.target.value)} />
                      ) : (
                        <Input value={current} onChange={(e) => set(e.target.value)} />
                      )}
                    </Field>
                  )
                })}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

function PolicyEditor({ value, onChange }: { value: PolicyContent; onChange: (value: PolicyContent) => void }) {
  const sections = value.sections
  const setSections = (next: typeof sections) => onChange({ ...value, sections: next })
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Page title"><Input value={value.title} onChange={(e) => onChange({ ...value, title: e.target.value })} /></Field>
        <Field label="Line under the title" hint="e.g. “Last updated: November 2026”. Leave empty to hide."><Input value={value.updated} onChange={(e) => onChange({ ...value, updated: e.target.value })} /></Field>
        <Field label="Browser tab title"><Input value={value.metaTitle} onChange={(e) => onChange({ ...value, metaTitle: e.target.value })} /></Field>
        <Field label="Search description"><Input value={value.metaDescription} onChange={(e) => onChange({ ...value, metaDescription: e.target.value })} /></Field>
      </div>
      <Field label="Introduction" hint="Paragraphs separated by a blank line. Bold: **text**. Links: [text](https://… or mailto:… or tel:…)">
        <Textarea rows={4} value={value.intro.join("\n\n")} onChange={(e) => onChange({ ...value, intro: e.target.value.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean) })} />
      </Field>
      <div className="space-y-3">
        {sections.map((section, index) => (
          <div key={`${section.id}-${index}`} className="rounded-lg border border-black/10 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-black/60">Section {index + 1}</p>
              <ListControls index={index} count={sections.length} onMove={(from, to) => setSections(move(sections, from, to))} onRemove={(i) => setSections(sections.filter((_, j) => j !== i))} />
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              <Field label="Heading"><Input value={section.title} onChange={(e) => setSections(sections.map((s, j) => (j === index ? { ...s, title: e.target.value } : s)))} /></Field>
              <Field label="Menu label"><Input value={section.navLabel} onChange={(e) => setSections(sections.map((s, j) => (j === index ? { ...s, navLabel: e.target.value } : s)))} /></Field>
              <Field label="Anchor id" hint="lowercase-with-dashes"><Input value={section.id} onChange={(e) => setSections(sections.map((s, j) => (j === index ? { ...s, id: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") } : s)))} /></Field>
            </div>
            <div className="mt-3">
              <Field label="Body" hint="Blank line between paragraphs. Start a line with “- ” for a bullet. Bold: **text**. Links: [text](mailto:…)">
                <Textarea rows={6} value={policyBlocksToText(section.blocks)} onChange={(e) => setSections(sections.map((s, j) => (j === index ? { ...s, blocks: policyTextToBlocks(e.target.value) } : s)))} />
              </Field>
            </div>
            <div className="mt-3 space-y-2">
              {section.subsections.map((sub, subIndex) => (
                <div key={subIndex} className="rounded-md border border-dashed border-black/15 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Input className="h-8 max-w-sm" value={sub.title} placeholder="Sub-heading" onChange={(e) => setSections(sections.map((s, j) => (j === index ? { ...s, subsections: s.subsections.map((x, k) => (k === subIndex ? { ...x, title: e.target.value } : x)) } : s)))} />
                    <Button type="button" variant="outline" size="icon" className="size-7 text-red-600" aria-label="Remove sub-section" onClick={() => setSections(sections.map((s, j) => (j === index ? { ...s, subsections: s.subsections.filter((_, k) => k !== subIndex) } : s)))}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  <Textarea className="mt-2" rows={4} value={policyBlocksToText(sub.blocks)} onChange={(e) => setSections(sections.map((s, j) => (j === index ? { ...s, subsections: s.subsections.map((x, k) => (k === subIndex ? { ...x, blocks: policyTextToBlocks(e.target.value) } : x)) } : s)))} />
                </div>
              ))}
              <Button type="button" variant="ghost" size="sm" className="text-xs" onClick={() => setSections(sections.map((s, j) => (j === index ? { ...s, subsections: [...s.subsections, { title: "", blocks: [] }] } : s)))}>
                <Plus className="size-3.5" /> Add sub-section
              </Button>
            </div>
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => setSections([...sections, { id: `section-${sections.length + 1}`, title: "", navLabel: "", blocks: [], subsections: [] }])}>
          <Plus className="size-3.5" /> Add section
        </Button>
      </div>
    </div>
  )
}

/* ───────────────────────── Manager ───────────────────────── */

/** Storefront page each tab edits, for the "View on site" link. */
const PAGE_PATHS: Record<SiteContentKey, string> = {
  homePage: "/",
  offerBanner: "/",
  productPage: "/#product",
  cartDrawer: "/",
  contactPage: "/contact-us",
  loginPage: "/login",
  signupPage: "/signin",
  checkoutPage: "/checkout",
  trackOrderPage: "/track-order",
  ...POLICY_PATHS,
}

const TAB_GROUPS: Array<{ title: string; keys: SiteContentKey[] }> = [
  { title: "Storefront", keys: ["homePage", "offerBanner", "productPage", "cartDrawer", "contactPage"] },
  { title: "Policies", keys: [...POLICY_KEYS] },
  { title: "Account & checkout", keys: PAGE_KEYS.filter((key) => ["loginPage", "signupPage", "checkoutPage", "trackOrderPage"].includes(key)) },
]
const ALL_TABS = TAB_GROUPS.flatMap((group) => group.keys)

export function ContentManager({ initial }: { initial: SiteContentAdminView }) {
  const router = useRouter()
  const [content, setContent] = useState<SiteContent>(initial.content)
  const [dirty, setDirty] = useState<Set<SiteContentKey>>(new Set())
  const [isPending, startTransition] = useTransition()
  const [active, setActive] = useState<SiteContentKey>("homePage")

  function update<K extends SiteContentKey>(key: K, value: SiteContent[K]) {
    setContent((current) => ({ ...current, [key]: value }))
    setDirty((current) => new Set(current).add(key))
  }

  function save(key: SiteContentKey) {
    startTransition(async () => {
      const result = await saveSiteContentAction({ key, value: content[key] })
      if (!result.success) {
        toast.error(result.message)
        return
      }
      toast.success(`${SITE_CONTENT_LABELS[key]} published.`)
      setDirty((current) => {
        const next = new Set(current)
        next.delete(key)
        return next
      })
      router.refresh()
    })
  }

  function reset(key: SiteContentKey) {
    startTransition(async () => {
      const result = await resetSiteContentAction({ key })
      if (!result.success) {
        toast.error(result.message)
        return
      }
      setContent((current) => ({ ...current, [key]: structuredClone(DEFAULT_SITE_CONTENT[key]) }))
      setDirty((current) => {
        const next = new Set(current)
        next.delete(key)
        return next
      })
      toast.success(`${SITE_CONTENT_LABELS[key]} restored to the original.`)
      router.refresh()
    })
  }

  function renderEditor(key: SiteContentKey) {
    if ((POLICY_KEYS as readonly string[]).includes(key)) {
      const policyKey = key as (typeof POLICY_KEYS)[number]
      return <PolicyEditor value={content[policyKey]} onChange={(v) => update(policyKey, v)} />
    }
    const pageKey = key as PageKey
    return <PageSectionsEditor pageKey={pageKey} value={content[pageKey]} onChange={(v) => update(pageKey, v)} />
  }

  return (
    <main className="min-h-full flex-1 bg-[#f5f5f5] p-4 text-black sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-semibold">
            <LayoutTemplate className="size-4" />
            Website content
            {isPending ? <Loader2 className="size-4 animate-spin text-black/40" /> : null}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-black/60">
            Edit the text, images and policies shown on the storefront. Changes go live as soon as you publish a section.
          </p>
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Link href="/dashboard/products" className="flex items-start gap-3 rounded-xl border border-black/10 bg-white p-3 text-sm shadow-sm transition hover:border-black/25">
          <Package className="mt-0.5 size-4 shrink-0 text-black/60" />
          <span>
            <span className="font-medium">Product name, price, MRP, photos, tags</span>
            <span className="block text-xs text-black/55">Edit the Clean Bean product in Products. Add a detail called “Net weight” to show it under the price.</span>
          </span>
        </Link>
        <Link href="/dashboard/discounts" className="flex items-start gap-3 rounded-xl border border-black/10 bg-white p-3 text-sm shadow-sm transition hover:border-black/25">
          <TicketPercent className="mt-0.5 size-4 shrink-0 text-black/60" />
          <span>
            <span className="font-medium">Coupons in the cart</span>
            <span className="block text-xs text-black/55">Active discount codes (amount or percentage off the order) are listed in the cart automatically.</span>
          </span>
        </Link>
      </div>

      <Tabs value={active} onValueChange={(value) => setActive(value as SiteContentKey)} className="mt-4">
        <div className="space-y-2">
          {TAB_GROUPS.map((group) => (
            <div key={group.title} className="flex flex-wrap items-center gap-2">
              <span className="w-full text-[11px] font-medium uppercase tracking-wider text-black/45 sm:w-36">{group.title}</span>
              <TabsList className="h-auto flex-wrap justify-start gap-1 bg-white p-1 shadow-sm">
                {group.keys.map((key) => (
                  <TabsTrigger key={key} value={key} className="text-xs data-[state=active]:bg-black data-[state=active]:text-white">
                    {SITE_CONTENT_LABELS[key]}
                    {dirty.has(key) ? <span className="ml-1 size-1.5 rounded-full bg-amber-500" /> : null}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          ))}
        </div>

        {ALL_TABS.map((key) => {
          const override = initial.overrides[key]
          return (
            <TabsContent key={key} value={key} className="mt-4">
              <section className="rounded-xl border border-black/10 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
                  <div>
                    <h2 className="text-sm font-semibold">{SITE_CONTENT_LABELS[key]}</h2>
                    <p className="text-xs text-black/55">
                      {override
                        ? `Last published ${new Date(override.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}${override.updatedBy ? ` by ${override.updatedBy}` : ""}`
                        : "Showing the original built-in content."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button asChild variant="ghost" className="h-8 text-xs">
                      <a href={PAGE_PATHS[key]} target="_blank" rel="noreferrer">
                        <ExternalLink className="size-3.5" />
                        View on site
                      </a>
                    </Button>
                    <Button type="button" variant="outline" className="h-8 text-xs" disabled={isPending || !override} onClick={() => reset(key)}>
                      <RotateCcw className="size-3.5" />
                      Restore original
                    </Button>
                    <Button type="button" className="h-8 text-xs" disabled={isPending || !dirty.has(key)} onClick={() => save(key)}>
                      Publish changes
                    </Button>
                  </div>
                </div>
                <div className="pt-4">{renderEditor(key)}</div>
              </section>
            </TabsContent>
          )
        })}
      </Tabs>
    </main>
  )
}
