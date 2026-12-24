"use client"

import { memo, useEffect, useRef } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { cn } from "@/lib/utils"

export const PLAYER_FEET_PCT = 8.85
export const PLAYER_HEAD_TOP_PCT = 56.73
export const STAGE_PCT_PER_BLOCK = 23.94
export const HYTALE_STAGE_PCT_PER_BLOCK = 26.6

const THEFASER_SKIN_PRIMARY =
  "https://textures.minecraft.net/texture/2171ce5c31c22d66cbe6fe5a20ae8edf3b5925774b9ca83d2e953ad0ca18f53c"
const THEFASER_SKIN_FALLBACK = "https://mc-heads.net/skin/TheFaser"

const skinImageCache = new Map<string, HTMLImageElement>()
const skinImagePending = new Map<string, Promise<HTMLImageElement | null>>()

function loadSingleSkinImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}

function loadCachedSkinImage(url: string): Promise<HTMLImageElement | null> {
  const cached = skinImageCache.get(url)
  if (cached) return Promise.resolve(cached)
  const pending = skinImagePending.get(url)
  if (pending) return pending

  const req = (async () => {
    let img = await loadSingleSkinImage(url)
    if (!img && url !== THEFASER_SKIN_FALLBACK) {
      img = await loadSingleSkinImage(THEFASER_SKIN_FALLBACK)
    }
    if (img) {
      skinImageCache.set(url, img)
    }
    skinImagePending.delete(url)
    return img
  })()

  skinImagePending.set(url, req)
  return req
}

function applyMinecraftBoxUVs(
  geometry: THREE.BoxGeometry,
  u: number,
  v: number,
  w: number,
  h: number,
  d: number,
  texW = 64,
  texH = 64
) {
  const uvAttr = geometry.attributes.uv as THREE.BufferAttribute

  const setFace = (
    faceIndex: number,
    px1: number,
    py1: number,
    px2: number,
    py2: number
  ) => {
    const eps = 0.01
    const uMin = (px1 + eps) / texW
    const uMax = (px2 - eps) / texW
    const vTop = 1 - (py1 + eps) / texH
    const vBot = 1 - (py2 - eps) / texH

    const base = faceIndex * 4
    uvAttr.setXY(base + 0, uMin, vTop)
    uvAttr.setXY(base + 1, uMax, vTop)
    uvAttr.setXY(base + 2, uMin, vBot)
    uvAttr.setXY(base + 3, uMax, vBot)
  }

  setFace(0, u + d + w, v + d, u + d + w + d, v + d + h)
  setFace(1, u, v + d, u + d, v + d + h)
  setFace(2, u + d, v, u + d + w, v + d)
  setFace(3, u + d + w, v + d, u + d + w + w, v)
  setFace(4, u + d, v + d, u + d + w, v + d + h)
  setFace(5, u + d + w + d, v + d, u + d + w + d + w, v + d + h)

  uvAttr.needsUpdate = true
}

function createSkinPart(
  w: number,
  h: number,
  d: number,
  u: number,
  v: number,
  mat: THREE.Material,
  inflate = 0
): THREE.Mesh {
  const geom = new THREE.BoxGeometry(
    w + inflate * 2,
    h + inflate * 2,
    d + inflate * 2
  )
  applyMinecraftBoxUVs(geom, u, v, w, h, d)
  return new THREE.Mesh(geom, mat)
}

export const Minecraft3DPlayer = memo(function Minecraft3DPlayer({
  skinUrl = THEFASER_SKIN_PRIMARY,
  className,
}: {
  skinUrl?: string
  className?: string
}) {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer | null = null
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      })
    } catch {
      const img = document.createElement("img")
      img.src = "https://mc-heads.net/body/TheFaser/220"
      img.alt = "TheFaser"
      img.style.width = "100%"
      img.style.height = "100%"
      img.style.objectFit = "contain"
      img.style.imageRendering = "pixelated"
      img.style.opacity = "0"
      img.style.transition = "opacity 220ms ease-out"
      img.onload = () => {
        img.style.opacity = "1"
      }
      container.replaceChildren(img)
      return
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const getDims = () => ({
      w: Math.max(80, Math.round(container.clientWidth) || 200),
      h: Math.max(80, Math.round(container.clientHeight) || 240),
    })

    const { w: initW, h: initH } = getDims()
    renderer.setPixelRatio(dpr)
    renderer.setSize(initW, initH, false)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.setClearColor(0x000000, 0)

    const canvas = renderer.domElement
    canvas.style.width = "100%"
    canvas.style.height = "100%"
    canvas.style.display = "block"
    canvas.style.cursor = "grab"
    canvas.style.touchAction = "pan-y"
    canvas.style.opacity = "0"
    canvas.style.transition = "opacity 220ms ease-out"
    container.replaceChildren(canvas)

    const scene = new THREE.Scene()

    const camera = new THREE.PerspectiveCamera(28, initW / initH, 0.1, 250)
    camera.position.set(0, 28.0, 134)
    camera.lookAt(0, 27.5, 0)

    const ambient = new THREE.AmbientLight(0xffffff, 2.05)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.85)
    keyLight.position.set(18, 30, 26)
    scene.add(keyLight)
    const fillLight = new THREE.DirectionalLight(0xd8ecff, 0.35)
    fillLight.position.set(-20, 10, -14)
    scene.add(fillLight)

    const innerMat = new THREE.MeshLambertMaterial({ color: 0xffffff })
    const outerMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    })

    const playerGroup = new THREE.Group()
    playerGroup.rotation.y = -0.18
    playerGroup.visible = false
    scene.add(playerGroup)

    const headPivot = new THREE.Group()
    headPivot.position.set(0, 24, 0)
    const headBase = createSkinPart(8, 8, 8, 0, 0, innerMat)
    headBase.position.y = 4
    const headHat = createSkinPart(8, 8, 8, 32, 0, outerMat, 0.45)
    headHat.position.y = 4
    headPivot.add(headBase, headHat)
    playerGroup.add(headPivot)

    const bodyBase = createSkinPart(8, 12, 4, 16, 16, innerMat)
    bodyBase.position.set(0, 18, 0)
    const bodyJacket = createSkinPart(8, 12, 4, 16, 32, outerMat, 0.25)
    bodyJacket.position.set(0, 18, 0)
    playerGroup.add(bodyBase, bodyJacket)

    const rightArmPivot = new THREE.Group()
    rightArmPivot.position.set(-6, 22, 0)
    const rArmBase = createSkinPart(4, 12, 4, 40, 16, innerMat)
    rArmBase.position.y = -4
    const rArmOuter = createSkinPart(4, 12, 4, 40, 32, outerMat, 0.25)
    rArmOuter.position.y = -4
    rightArmPivot.add(rArmBase, rArmOuter)
    playerGroup.add(rightArmPivot)

    const leftArmPivot = new THREE.Group()
    leftArmPivot.position.set(6, 22, 0)
    const lArmBase = createSkinPart(4, 12, 4, 32, 48, innerMat)
    lArmBase.position.y = -4
    const lArmOuter = createSkinPart(4, 12, 4, 48, 48, outerMat, 0.25)
    lArmOuter.position.y = -4
    leftArmPivot.add(lArmBase, lArmOuter)
    playerGroup.add(leftArmPivot)

    const rightLegPivot = new THREE.Group()
    rightLegPivot.position.set(-2, 12, 0)
    const rLegBase = createSkinPart(4, 12, 4, 0, 16, innerMat)
    rLegBase.position.y = -6
    const rLegOuter = createSkinPart(4, 12, 4, 0, 32, outerMat, 0.25)
    rLegOuter.position.y = -6
    rightLegPivot.add(rLegBase, rLegOuter)
    playerGroup.add(rightLegPivot)

    const leftLegPivot = new THREE.Group()
    leftLegPivot.position.set(2, 12, 0)
    const lLegBase = createSkinPart(4, 12, 4, 16, 48, innerMat)
    lLegBase.position.y = -6
    const lLegOuter = createSkinPart(4, 12, 4, 0, 48, outerMat, 0.25)
    lLegOuter.position.y = -6
    leftLegPivot.add(lLegBase, lLegOuter)
    playerGroup.add(leftLegPivot)

    let loadedTex: THREE.Texture | null = null
    let disposed = false
    let skinReady = false

    const applySkinImage = (img: HTMLImageElement) => {
      if (disposed || !renderer) return
      const tex = new THREE.Texture(img)
      tex.magFilter = THREE.NearestFilter
      tex.minFilter = THREE.NearestFilter
      tex.generateMipmaps = false
      tex.colorSpace = THREE.SRGBColorSpace
      tex.needsUpdate = true
      loadedTex = tex
      innerMat.map = tex
      innerMat.needsUpdate = true
      outerMat.map = tex
      outerMat.needsUpdate = true
      playerGroup.visible = true
      skinReady = true
      renderer.render(scene, camera)
      requestAnimationFrame(() => {
        if (!disposed) {
          canvas.style.opacity = "1"
        }
      })
    }

    const cachedSkin = skinImageCache.get(skinUrl)
    if (cachedSkin) {
      applySkinImage(cachedSkin)
    } else {
      void loadCachedSkinImage(skinUrl).then((img) => {
        if (img) applySkinImage(img)
      })
    }

    let dragging = false
    let lastX = 0
    let targetRotY = playerGroup.rotation.y

    const onPointerDown = (e: PointerEvent) => {
      dragging = true
      lastX = e.clientX
      ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return
      const dx = e.clientX - lastX
      lastX = e.clientX
      targetRotY += dx * 0.015
    }
    const onPointerUp = () => {
      dragging = false
    }

    canvas.addEventListener("pointerdown", onPointerDown)
    window.addEventListener("pointermove", onPointerMove)
    window.addEventListener("pointerup", onPointerUp)

    const resizeObserver = new ResizeObserver(() => {
      if (!renderer || disposed) return
      const { w, h } = getDims()
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    })
    resizeObserver.observe(container)

    let rafId = 0
    const start = performance.now()
    const animate = (now: number) => {
      if (disposed || !renderer) return
      const t = (now - start) * 0.001

      headPivot.rotation.y = Math.sin(t * 0.85) * 0.12
      headPivot.rotation.x = Math.sin(t * 0.6) * 0.03
      rightArmPivot.rotation.x = Math.sin(t * 1.3) * 0.04
      rightArmPivot.rotation.z = -0.04 - Math.sin(t * 1.1) * 0.02
      leftArmPivot.rotation.x = -Math.sin(t * 1.3) * 0.04
      leftArmPivot.rotation.z = 0.04 + Math.sin(t * 1.1) * 0.02

      playerGroup.rotation.y += (targetRotY - playerGroup.rotation.y) * 0.14
      if (skinReady) {
        renderer.render(scene, camera)
      }
      rafId = requestAnimationFrame(animate)
    }
    rafId = requestAnimationFrame(animate)

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      canvas.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
        }
      })
      innerMat.dispose()
      outerMat.dispose()
      loadedTex?.dispose()
      renderer?.dispose()
    }
  }, [skinUrl])

  return (
    <div
      ref={mountRef}
      className={cn("relative select-none", className)}
    />
  )
})

const HYTALE_PLAYER_GLB_URL = "/assets/hytale_player.glb"
let hytaleGlbBufferPromise: Promise<ArrayBuffer | null> | null = null

function loadHytaleGlbBuffer(): Promise<ArrayBuffer | null> {
  if (!hytaleGlbBufferPromise) {
    hytaleGlbBufferPromise = fetch(HYTALE_PLAYER_GLB_URL)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .catch(() => null)
  }
  return hytaleGlbBufferPromise
}

export const Hytale3DPlayer = memo(function Hytale3DPlayer({
  className,
}: {
  className?: string
}) {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer | null = null
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      })
    } catch {
      return
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const getDims = () => ({
      w: Math.max(80, Math.round(container.clientWidth) || 200),
      h: Math.max(80, Math.round(container.clientHeight) || 240),
    })

    const { w: initW, h: initH } = getDims()
    renderer.setPixelRatio(dpr)
    renderer.setSize(initW, initH, false)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.setClearColor(0x000000, 0)

    const canvas = renderer.domElement
    canvas.style.width = "100%"
    canvas.style.height = "100%"
    canvas.style.display = "block"
    canvas.style.cursor = "grab"
    canvas.style.touchAction = "pan-y"
    canvas.style.opacity = "0"
    canvas.style.transition = "opacity 220ms ease-out"
    container.replaceChildren(canvas)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(28, initW / initH, 0.1, 250)
    camera.position.set(0, 28.0, 134)
    camera.lookAt(0, 27.5, 0)

    const ambient = new THREE.AmbientLight(0xffffff, 2.3)
    scene.add(ambient)
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.0)
    keyLight.position.set(18, 34, 28)
    scene.add(keyLight)
    const fillLight = new THREE.DirectionalLight(0xd8ecff, 0.45)
    fillLight.position.set(-20, 14, -16)
    scene.add(fillLight)

    const playerGroup = new THREE.Group()
    playerGroup.rotation.y = -0.18
    playerGroup.visible = false
    scene.add(playerGroup)

    let disposed = false
    let modelReady = false

    void loadHytaleGlbBuffer().then((buf) => {
      if (disposed || !buf || !renderer) return
      const loader = new GLTFLoader()
      loader.parse(
        buf.slice(0),
        "",
        (gltf) => {
          if (disposed || !renderer) return
          const model = gltf.scene
          model.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              const mats = Array.isArray(obj.material)
                ? obj.material
                : [obj.material]
              for (const mat of mats) {
                if (mat && "map" in mat && mat.map instanceof THREE.Texture) {
                  mat.map.magFilter = THREE.NearestFilter
                  mat.map.minFilter = THREE.NearestFilter
                  mat.map.generateMipmaps = false
                  mat.map.colorSpace = THREE.SRGBColorSpace
                  mat.map.needsUpdate = true
                }
                if (mat instanceof THREE.MeshStandardMaterial) {
                  mat.roughness = 0.92
                  mat.metalness = 0
                  mat.needsUpdate = true
                }
              }
            }
          })

          const box = new THREE.Box3().setFromObject(model)
          const size = new THREE.Vector3()
          const center = new THREE.Vector3()
          box.getSize(size)
          box.getCenter(center)

          const scale = size.y > 0 ? 34 / size.y : 1
          model.scale.setScalar(scale)
          model.position.set(
            -center.x * scale,
            -box.min.y * scale,
            -center.z * scale
          )

          playerGroup.add(model)
          playerGroup.visible = true
          modelReady = true
          renderer.render(scene, camera)
          requestAnimationFrame(() => {
            if (!disposed) {
              canvas.style.opacity = "1"
            }
          })
        },
        () => {}
      )
    })

    let dragging = false
    let lastX = 0
    let targetRotY = playerGroup.rotation.y

    const onPointerDown = (e: PointerEvent) => {
      dragging = true
      lastX = e.clientX
      ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
    }
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return
      const dx = e.clientX - lastX
      lastX = e.clientX
      targetRotY += dx * 0.015
    }
    const onPointerUp = () => {
      dragging = false
    }

    canvas.addEventListener("pointerdown", onPointerDown)
    window.addEventListener("pointermove", onPointerMove)
    window.addEventListener("pointerup", onPointerUp)

    const resizeObserver = new ResizeObserver(() => {
      if (!renderer || disposed) return
      const { w, h } = getDims()
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    })
    resizeObserver.observe(container)

    let rafId = 0
    const start = performance.now()
    const animate = (now: number) => {
      if (disposed || !renderer) return
      const elapsed = (now - start) * 0.001
      const idleSway = dragging ? 0 : Math.sin(elapsed * 0.85) * 0.06
      playerGroup.rotation.y +=
        (targetRotY + idleSway - playerGroup.rotation.y) * 0.14
      if (modelReady) {
        renderer.render(scene, camera)
      }
      rafId = requestAnimationFrame(animate)
    }
    rafId = requestAnimationFrame(animate)

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      resizeObserver.disconnect()
      canvas.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
          const mats = Array.isArray(obj.material)
            ? obj.material
            : [obj.material]
          for (const mat of mats) {
            if (mat && "map" in mat && mat.map instanceof THREE.Texture) {
              mat.map.dispose()
            }
            mat?.dispose()
          }
        }
      })
      renderer?.dispose()
    }
  }, [])

  return (
    <div
      ref={mountRef}
      className={cn("relative select-none", className)}
    />
  )
})
