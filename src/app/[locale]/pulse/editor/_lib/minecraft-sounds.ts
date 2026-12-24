const DEFAULT_SOUND_VERSION = "1.21.4"

type RawSoundEntry =
  | string
  | {
      name: string
      volume?: number
      pitch?: number
      weight?: number
      type?: "file" | "event"
    }

interface RawSoundEvent {
  sounds?: RawSoundEntry[]
  subtitle?: string
}

export interface SoundCatalogItem {
  id: string
  shortName: string
  category: string
}

let catalogPromise: Promise<{
  raw: Record<string, RawSoundEvent>
  items: SoundCatalogItem[]
}> | null = null

const audioBufferCache = new Map<string, Promise<AudioBuffer>>()
let sharedAudioContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null
  if (!sharedAudioContext) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!Ctor) return null
    sharedAudioContext = new Ctor()
  }
  if (sharedAudioContext.state === "suspended") {
    void sharedAudioContext.resume()
  }
  return sharedAudioContext
}

export async function loadMinecraftSoundsCatalog(
  version = DEFAULT_SOUND_VERSION
): Promise<{
  raw: Record<string, RawSoundEvent>
  items: SoundCatalogItem[]
}> {
  if (catalogPromise) return catalogPromise

  catalogPromise = fetch(
    `https://assets.mcasset.cloud/${version}/assets/minecraft/sounds.json`,
    { cache: "force-cache" }
  )
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const raw = (await res.json()) as Record<string, RawSoundEvent>
      const items: SoundCatalogItem[] = Object.keys(raw)
        .sort()
        .map((key) => ({
          id: `minecraft:${key}`,
          shortName: key,
          category: key.split(".")[0] ?? "other",
        }))
      return { raw, items }
    })
    .catch((err) => {
      catalogPromise = null
      throw err
    })

  return catalogPromise
}

function pickWeightedEntry(entries: RawSoundEntry[]): RawSoundEntry | null {
  if (entries.length === 0) return null
  const totalWeight = entries.reduce(
    (acc, item) => acc + (typeof item === "string" ? 1 : (item.weight ?? 1)),
    0
  )
  let r = Math.random() * totalWeight
  for (const item of entries) {
    const w = typeof item === "string" ? 1 : (item.weight ?? 1)
    r -= w
    if (r <= 0) return item
  }
  return entries[0]
}

function resolveSoundFile(
  eventKey: string,
  raw: Record<string, RawSoundEvent>,
  depth = 0
): { path: string; entryVolume: number; entryPitch: number } | null {
  if (depth > 5) return null
  const normalized = eventKey.replace(/^minecraft:/, "")
  const def = raw[normalized]
  if (!def?.sounds || def.sounds.length === 0) return null

  const picked = pickWeightedEntry(def.sounds)
  if (!picked) return null

  if (typeof picked === "string") {
    return {
      path: picked.replace(/^minecraft:/, ""),
      entryVolume: 1,
      entryPitch: 1,
    }
  }

  if (picked.type === "event") {
    return resolveSoundFile(picked.name, raw, depth + 1)
  }

  return {
    path: picked.name.replace(/^minecraft:/, ""),
    entryVolume: picked.volume ?? 1,
    entryPitch: picked.pitch ?? 1,
  }
}

async function decodeOgg(url: string, ctx: AudioContext): Promise<AudioBuffer> {
  const cached = audioBufferCache.get(url)
  if (cached) return cached

  const promise = fetch(url, { cache: "force-cache" })
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const arr = await res.arrayBuffer()
      return ctx.decodeAudioData(arr)
    })
    .catch((err) => {
      audioBufferCache.delete(url)
      throw err
    })

  audioBufferCache.set(url, promise)
  return promise
}

export async function playMinecraftSound(
  soundEventId: string,
  volume = 1.0,
  pitch = 1.0,
  version = DEFAULT_SOUND_VERSION
): Promise<void> {
  const { raw } = await loadMinecraftSoundsCatalog(version)
  const resolved = resolveSoundFile(soundEventId, raw)
  if (!resolved) {
    throw new Error(`Звук не найден: ${soundEventId}`)
  }

  const url = `https://assets.mcasset.cloud/${version}/assets/minecraft/sounds/${resolved.path}.ogg`
  const ctx = getAudioContext()

  const clampedVolume = Math.max(0, Math.min(2, volume * resolved.entryVolume))
  const clampedPitch = Math.max(0.25, Math.min(3, pitch * resolved.entryPitch))

  if (ctx) {
    try {
      if (ctx.state === "suspended") {
        await ctx.resume()
      }
      const buffer = await decodeOgg(url, ctx)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.playbackRate.value = clampedPitch

      const gain = ctx.createGain()
      gain.gain.value = Math.min(1.5, clampedVolume)

      source.connect(gain)
      gain.connect(ctx.destination)
      source.start(0)
      return
    } catch {}
  }

  const audio = new Audio(url)
  audio.crossOrigin = "anonymous"
  audio.volume = Math.min(1, clampedVolume)
  audio.playbackRate = clampedPitch
  await audio.play()
}
