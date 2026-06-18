import { Suspense } from "react"
import { Loader2, WifiOff } from "lucide-react"
import { getCategories, getChannels } from "@/lib/iptv"
import IptvApp from "@/components/iptv-app"

export const revalidate = 1800

function LoadingScreen() {
  return (
    <div className="flex h-[100dvh] flex-col items-center justify-center gap-3 text-muted-foreground">
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
      <p className="text-sm">Chargement des chaînes…</p>
    </div>
  )
}

async function ChannelsLoader() {
  try {
    const channels = await getChannels()
    const categories = getCategories(channels)
    return <IptvApp channels={channels} categories={categories} />
  } catch {
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center gap-3 px-6 text-center text-muted-foreground">
        <WifiOff className="h-10 w-10 text-destructive" />
        <p className="text-sm font-medium text-foreground">Impossible de charger les chaînes</p>
        <p className="max-w-sm text-xs">
          La liste de chaînes n&apos;a pas pu être récupérée. Vérifiez votre connexion et réessayez.
        </p>
      </div>
    )
  }
}

export default function Page() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <ChannelsLoader />
    </Suspense>
  )
}
