"use client"

import { useMemo, useState } from "react"
import { Search, Tv } from "lucide-react"
import type { Channel } from "@/lib/iptv"
import { cn } from "@/lib/utils"

type Props = {
  channels: Channel[]
  categories: string[]
  activeId: string | null
  onSelect: (channel: Channel) => void
}

export default function ChannelList({ channels, categories, activeId, onSelect }: Props) {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<string>("Toutes les chaînes")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return channels.filter((ch) => {
      const matchesCategory = category === "Toutes les chaînes" || ch.categories.includes(category)
      const matchesQuery = q === "" ||
        ch.name.toLowerCase().includes(q) ||
        ch.country.toLowerCase().includes(q) ||
        ch.categories.some(cat => cat.toLowerCase().includes(q))
      return matchesCategory && matchesQuery
    })
  }, [channels, query, category])

  const allCategories = ["Toutes les chaînes", ...categories]

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Search */}
      <div className="relative shrink-0">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher une chaîne, un pays ou une catégorie…"
          className="w-full rounded-lg border border-border bg-card py-2.5 pl-10 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-ring"
          aria-label="Rechercher une chaîne"
        />
      </div>

      {/* Category filters */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar shrink-0" role="tablist" aria-label="Filtrer par catégorie">
        {allCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={category === cat}
            onClick={() => setCategory(cat)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap",
              category === cat
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Count */}
      <p className="text-xs text-muted-foreground shrink-0">
        {filtered.length} chaîne{filtered.length !== 1 ? "s" : ""} disponible{filtered.length !== 1 ? "s" : ""}
      </p>

      {/* List */}
      <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-border bg-card/40">
        {filtered.length === 0 ? (
          <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
            <Tv className="h-8 w-8 opacity-50" />
            <p className="text-sm">Aucune chaîne ne correspond</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 p-3">
            {filtered.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onSelect(ch)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border border-border bg-card/45 p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-accent/40 hover:shadow-sm",
                  activeId === ch.id && "border-primary bg-primary/5 ring-1 ring-primary",
                )}
                aria-current={activeId === ch.id}
              >
                {/* Logo */}
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/80 bg-background p-1 shadow-sm">
                  {ch.logo ? (
                    <>
                      <img
                        src={ch.logo}
                        alt=""
                        crossOrigin="anonymous"
                        className="h-full w-full object-contain"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = "none"
                          const parent = e.currentTarget.parentElement
                          if (parent) {
                            const fallback = parent.querySelector(".logo-fallback")
                            if (fallback) fallback.classList.remove("hidden")
                          }
                        }}
                      />
                      <Tv className="logo-fallback hidden h-5 w-5 text-muted-foreground" />
                    </>
                  ) : (
                    <Tv className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                {/* Info */}
                <div className="min-w-0 flex-1 flex flex-col gap-1">
                  <span className="block truncate text-sm font-semibold text-foreground leading-snug">{ch.name}</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {/* Country Badge */}
                    <span className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground border border-border/50">
                      {ch.country}
                    </span>
                    {/* Category Badge */}
                    {ch.genre && (
                      <span className="inline-flex items-center rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary border border-primary/10">
                        {ch.genre}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
