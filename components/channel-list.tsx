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
  const [category, setCategory] = useState<string>("Toutes")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return channels.filter((ch) => {
      const matchesCategory = category === "Toutes" || ch.categories.includes(category)
      const matchesQuery = q === "" || ch.name.toLowerCase().includes(q)
      return matchesCategory && matchesQuery
    })
  }, [channels, query, category])

  const allCategories = ["Toutes", ...categories]

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Search */}
      <div className="relative shrink-0">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher une chaîne…"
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
        {filtered.length} chaîne{filtered.length !== 1 ? "s" : ""}
      </p>

      {/* List */}
      <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-border bg-card/40">
        {filtered.length === 0 ? (
          <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
            <Tv className="h-8 w-8 opacity-50" />
            <p className="text-sm">Aucune chaîne ne correspond</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((ch) => (
              <li key={ch.id}>
                <button
                  type="button"
                  onClick={() => onSelect(ch)}
                  className={cn(
                    "flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent",
                    activeId === ch.id && "bg-accent",
                  )}
                  aria-current={activeId === ch.id}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-background">
                    {ch.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={ch.logo || "/placeholder.svg"}
                        alt=""
                        crossOrigin="anonymous"
                        className="h-full w-full object-contain"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = "none"
                        }}
                      />
                    ) : (
                      <Tv className="h-4 w-4 text-muted-foreground" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{ch.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{ch.group}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
