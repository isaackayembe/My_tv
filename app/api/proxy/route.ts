import { type NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

const PROXY_BASE = "/api/proxy?url="

function isPlaylist(contentType: string | null, body: string) {
  if (contentType && (contentType.includes("mpegurl") || contentType.includes("vnd.apple"))) {
    return true
  }
  return body.trimStart().startsWith("#EXTM3U")
}

/**
 * Rewrites every URI inside an HLS manifest so that segments and
 * sub-playlists are also fetched through this proxy (avoids CORS).
 */
function rewriteManifest(manifest: string, baseUrl: string): string {
  const base = new URL(baseUrl)

  const resolve = (uri: string) => {
    try {
      const abs = new URL(uri, base).toString()
      return `${PROXY_BASE}${encodeURIComponent(abs)}`
    } catch {
      return uri
    }
  }

  return manifest
    .split("\n")
    .map((line) => {
      const trimmed = line.trim()
      if (!trimmed) return line

      // Rewrite URI="..." attributes (e.g. EXT-X-KEY, EXT-X-MEDIA)
      if (trimmed.startsWith("#")) {
        return line.replace(/URI="([^"]+)"/g, (_m, uri) => `URI="${resolve(uri)}"`)
      }

      // Otherwise it's a segment / variant URL line
      return resolve(trimmed)
    })
    .join("\n")
}

export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get("url")

  if (!target) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 })
  }

  let targetUrl: URL
  try {
    targetUrl = new URL(target)
  } catch {
    return NextResponse.json({ error: "Invalid url parameter" }, { status: 400 })
  }

  if (targetUrl.protocol !== "http:" && targetUrl.protocol !== "https:") {
    return NextResponse.json({ error: "Unsupported protocol" }, { status: 400 })
  }

  try {
    const upstream = await fetch(targetUrl.toString(), {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; IPTV-Viewer/1.0)",
        Accept: "*/*",
      },
      cache: "no-store",
    })

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream responded with ${upstream.status}` },
        { status: upstream.status },
      )
    }

    const contentType = upstream.headers.get("content-type")

    // Peek as text to detect HLS manifests.
    const buffer = await upstream.arrayBuffer()
    const head = new TextDecoder().decode(buffer.slice(0, 64))

    if (isPlaylist(contentType, head)) {
      const manifest = new TextDecoder().decode(buffer)
      const rewritten = rewriteManifest(manifest, targetUrl.toString())
      return new NextResponse(rewritten, {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.apple.mpegurl",
          "Cache-Control": "no-store",
          "Access-Control-Allow-Origin": "*",
        },
      })
    }

    // Binary passthrough (segments, keys, etc.)
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType ?? "application/octet-stream",
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Proxy request failed" },
      { status: 502 },
    )
  }
}
