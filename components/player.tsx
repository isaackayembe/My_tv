"use client"

import { useEffect, useRef, useState } from "react"
import Hls from "hls.js"
import { AlertTriangle, Loader2, Radio } from "lucide-react"
import type { Channel } from "@/lib/iptv"

type Status = "idle" | "loading" | "playing" | "error"

function proxied(url: string) {
  return `/api/proxy?url=${encodeURIComponent(url)}`
}

export default function Player({ channel }: { channel: Channel | null }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const [status, setStatus] = useState<Status>("idle")

  useEffect(() => {
    const video = videoRef.current
    if (!video || !channel) {
      setStatus("idle")
      return
    }

    setStatus("loading")
    const src = proxied(channel.url)

    // Clean up any previous instance.
    if (hlsRef.current) {
      hlsRef.current.destroy()
      hlsRef.current = null
    }

    let cancelled = false

    const handlePlaying = () => {
      if (!cancelled) setStatus("playing")
    }
    video.addEventListener("playing", handlePlaying)

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        manifestLoadingTimeOut: 15000,
        fragLoadingTimeOut: 20000,
      })
      hlsRef.current = hls
      hls.loadSource(src)
      hls.attachMedia(video)

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {
          /* autoplay may be blocked; user can press play */
        })
      })

      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (!data.fatal) return
        switch (data.type) {
          case Hls.ErrorTypes.NETWORK_ERROR:
            hls.startLoad()
            break
          case Hls.ErrorTypes.MEDIA_ERROR:
            hls.recoverMediaError()
            break
          default:
            if (!cancelled) setStatus("error")
            hls.destroy()
            break
        }
      })
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Native HLS (Safari)
      video.src = src
      video.addEventListener("loadedmetadata", () => {
        video.play().catch(() => {})
      })
      video.addEventListener("error", () => {
        if (!cancelled) setStatus("error")
      })
    } else {
      setStatus("error")
    }

    return () => {
      cancelled = true
      video.removeEventListener("playing", handlePlaying)
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
    }
  }, [channel])

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-border bg-black">
      <video
        ref={videoRef}
        controls
        playsInline
        className="h-full w-full bg-black"
        aria-label={channel ? `Lecture de ${channel.name}` : "Lecteur vidéo"}
      />

      {/* Channel name badge */}
      {channel && status !== "error" && (
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/70 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-sm">
          <Radio className="h-4 w-4 text-primary" />
          <span className="max-w-[60vw] truncate">{channel.name}</span>
        </div>
      )}

      {/* Idle state */}
      {status === "idle" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center text-muted-foreground">
          <Radio className="h-10 w-10 opacity-50" />
          <p className="text-sm">Sélectionnez une chaîne pour commencer</p>
        </div>
      )}

      {/* Loading state */}
      {status === "loading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60 text-center text-white">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm">Chargement du flux…</p>
        </div>
      )}

      {/* Error state */}
      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 px-6 text-center text-white">
          <AlertTriangle className="h-9 w-9 text-destructive" />
          <p className="text-sm font-medium">Ce flux est indisponible</p>
          <p className="max-w-sm text-xs text-white/70">
            La chaîne ne répond pas ou n&apos;est plus diffusée. Essayez-en une autre.
          </p>
        </div>
      )}
    </div>
  )
}
