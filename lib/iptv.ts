import { parseM3U } from "@iptv/playlist"

export type Channel = {
  id: string
  name: string
  logo?: string
  group: string
  categories: string[]
  url: string
}

const PLAYLIST_URL = "https://iptv-org.github.io/iptv/index.m3u"

// Cap the number of channels we expose to keep the UI responsive.
const MAX_CHANNELS = 800

let cache: { data: Channel[]; timestamp: number } | null = null
const CACHE_TTL = 1000 * 60 * 30 // 30 minutes

export async function getChannels(): Promise<Channel[]> {
  if (cache && Date.now() - cache.timestamp < CACHE_TTL) {
    return cache.data
  }

  const res = await fetch(PLAYLIST_URL, {
    // Revalidate on the server periodically.
    next: { revalidate: 1800 },
  })

  if (!res.ok) {
    throw new Error(`Failed to fetch playlist: ${res.status}`)
  }

  const text = await res.text()
  const playlist = parseM3U(text)

  const seen = new Set<string>()
  const channels: Channel[] = []

  for (const ch of playlist.channels) {
    const url = ch.url ?? ch.urls?.[0]
    const name = ch.tvgName || ch.name
    if (!url || !name) continue
    if (!url.includes(".m3u8")) continue // only HLS streams
    if (seen.has(url)) continue
    seen.add(url)

    const rawGroup = ch.groupTitle?.trim() || "Autres"
    const categories = rawGroup
      .split(";")
      .map((c) => c.trim())
      .filter(Boolean)
    if (categories.length === 0) categories.push("Autres")

    channels.push({
      id: ch.tvgId || `${name}-${channels.length}`,
      name,
      logo: ch.tvgLogo || undefined,
      group: categories[0],
      categories,
      url,
    })

    if (channels.length >= MAX_CHANNELS) break
  }

  channels.sort((a, b) => a.name.localeCompare(b.name))

  cache = { data: channels, timestamp: Date.now() }
  return channels
}

export function getCategories(channels: Channel[]): string[] {
  const set = new Set<string>()
  for (const ch of channels) {
    for (const cat of ch.categories) set.add(cat)
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b))
}
