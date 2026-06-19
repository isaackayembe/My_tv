export type Channel = {
  id: string
  name: string
  logo?: string
  country: string
  genre?: string
  group: string
  categories: string[]
  url: string
}

const CHANNELS_API = "https://iptv-org.github.io/api/channels.json"
const STREAMS_API = "https://iptv-org.github.io/api/streams.json"
const LOGOS_API = "https://iptv-org.github.io/api/logos.json"

const COUNTRY_MAP: Record<string, string> = {
  FR: "France",
  US: "USA",
  CD: "RDC",
  CM: "Cameroun",
  CI: "Côte d'Ivoire",
  SN: "Sénégal",
  NG: "Nigeria",
  ZA: "Afrique du Sud",
  KE: "Kenya",
}

const CATEGORY_MAP: Record<string, string> = {
  news: "Actualités",
  sports: "Sport",
  music: "Musique",
  general: "Généralistes",
  kids: "Jeunesse",
  animation: "Jeunesse",
  religious: "Religion",
}

export const TARGET_CATEGORIES = [
  "France",
  "USA",
  "RDC",
  "Cameroun",
  "Côte d'Ivoire",
  "Sénégal",
  "Nigeria",
  "Afrique du Sud",
  "Kenya",
  "Actualités",
  "Sport",
  "Musique",
  "Généralistes",
  "Jeunesse",
  "Religion",
]

let cache: { data: Channel[]; timestamp: number } | null = null
const CACHE_TTL = 1000 * 60 * 30 // 30 minutes

interface RawChannel {
  id: string
  name: string
  country: string
  categories?: string[]
}

interface RawStream {
  channel: string | null
  url: string
}

interface RawLogo {
  channel: string | null
  url: string
}

export async function getChannels(): Promise<Channel[]> {
  if (cache && Date.now() - cache.timestamp < CACHE_TTL) {
    return cache.data
  }

  const [channelsRes, streamsRes, logosRes] = await Promise.all([
    fetch(CHANNELS_API, { next: { revalidate: 1800 } }),
    fetch(STREAMS_API, { next: { revalidate: 1800 } }),
    fetch(LOGOS_API, { next: { revalidate: 1800 } }),
  ])

  if (!channelsRes.ok || !streamsRes.ok || !logosRes.ok) {
    throw new Error("Impossible de charger les données IPTV depuis l'API officielle")
  }

  const rawChannels: RawChannel[] = await channelsRes.json()
  const rawStreams: RawStream[] = await streamsRes.json()
  const rawLogos: RawLogo[] = await logosRes.json()

  // 1. Filter channels by target countries immediately and build a map
  const channelsMap = new Map<string, Channel>()

  for (const rc of rawChannels) {
    if (!rc.country) continue
    const countryName = COUNTRY_MAP[rc.country.toUpperCase()]
    if (!countryName) continue // Not one of our target countries

    // Map categories to French names
    const mappedCategories: string[] = []
    for (const cat of rc.categories || []) {
      const mapped = CATEGORY_MAP[cat.toLowerCase()]
      if (mapped && !mappedCategories.includes(mapped)) {
        mappedCategories.push(mapped)
      }
    }

    // Default category if none matched
    if (mappedCategories.length === 0) {
      mappedCategories.push("Généralistes")
    }

    const genre = mappedCategories[0]

    // Create the base Channel object
    channelsMap.set(rc.id, {
      id: rc.id,
      name: rc.name,
      country: countryName,
      genre,
      group: genre,
      categories: [countryName, ...mappedCategories],
      url: "", // filled below
    })
  }

  // 2. Merge stream URLs for target channels
  for (const rs of rawStreams) {
    if (!rs.channel || !rs.url) continue
    const channel = channelsMap.get(rs.channel)
    if (!channel) continue

    // Skip if channel already has a URL or if stream is not HLS
    if (channel.url) continue
    if (rs.url.includes(".m3u8")) {
      channel.url = rs.url
    }
  }

  // 3. Merge logos for target channels
  for (const rl of rawLogos) {
    if (!rl.channel || !rl.url) continue
    const channel = channelsMap.get(rl.channel)
    if (!channel) continue

    // Keep the first logo found
    if (channel.logo) continue
    channel.logo = rl.url
  }

  // 4. Keep only channels with a valid stream URL
  const processedChannels = Array.from(channelsMap.values()).filter(
    (ch) => ch.url !== ""
  )

  // Sort channels by name
  processedChannels.sort((a, b) => a.name.localeCompare(b.name))

  cache = { data: processedChannels, timestamp: Date.now() }
  return processedChannels
}

export function getCategories(channels: Channel[]): string[] {
  return TARGET_CATEGORIES
}
