"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { Loader2, Tv } from "lucide-react"
import type { Channel } from "@/lib/iptv"
import ChannelList from "@/components/channel-list"

// Lazy-load the player on the client only (no SSR) since hls.js needs the DOM.
const Player = dynamic(() => import("@/components/player"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-xl border border-border bg-black">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  ),
})

type Props = {
  channels: Channel[]
  categories: string[]
}

export default function IptvApp({ channels, categories }: Props) {
  const [current, setCurrent] = useState<Channel | null>(null)

  return (
    <main className="mx-auto flex h-[100dvh] max-w-5xl flex-col gap-4 px-4 py-4">
      <header className="flex items-center gap-2 shrink-0">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Tv className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-lg font-semibold leading-tight text-foreground">Stream TV</h1>
          <p className="text-xs text-muted-foreground">Chaînes IPTV en direct · iptv-org</p>
        </div>
      </header>

      {/* Player: aspect-video on mobile, ~45vh on desktop */}
      <div className="w-full aspect-video md:h-[45vh] md:aspect-auto shrink-0">
        <Player channel={current} />
      </div>

      {/* Channel list fills the rest and scrolls */}
      <ChannelList
        channels={channels}
        categories={categories}
        activeId={current?.id ?? null}
        onSelect={setCurrent}
      />
    </main>
  )
}
