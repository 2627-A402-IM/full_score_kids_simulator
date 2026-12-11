import { useEffect, useRef } from 'react'

/**
 * Crisp pixel-art canvas with:
 * 1. Continuous retro-cadence live animation (~8 FPS)
 * 2. Live-drawn pixel reveal sweep whenever `drawKey` changes
 */
export function PixelCanvas({
  width = 160,
  height = 84,
  draw,
  drawKey = 'default',
  liveReveal = true,
  fps = 8,
  className = '',
  ariaLabel = 'Pixel art scene',
}) {
  const canvasRef = useRef(null)
  const drawRef = useRef(draw)
  drawRef.current = draw

  const revealStartRef = useRef(performance.now())
  const lastDrawKeyRef = useRef(drawKey)

  useEffect(() => {
    if (drawKey !== lastDrawKeyRef.current) {
      lastDrawKeyRef.current = drawKey
      revealStartRef.current = performance.now()
    }
  }, [drawKey])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const offscreen = document.createElement('canvas')
    offscreen.width = width
    offscreen.height = height
    const offCtx = offscreen.getContext('2d')

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const revealDuration = liveReveal && !reducedMotion ? 520 : 0
    revealStartRef.current = performance.now()

    let rafId = 0
    let frame = 0
    let lastFrameTime = 0
    const frameInterval = 1000 / fps

    const render = now => {
      const elapsed = now - revealStartRef.current
      const progress = revealDuration > 0 ? Math.min(1, elapsed / revealDuration) : 1
      const isRevealing = progress < 1

      if (now - lastFrameTime >= frameInterval || isRevealing) {
        if (now - lastFrameTime >= frameInterval) {
          frame = reducedMotion ? 0 : frame + 1
          lastFrameTime = now
        }

        offCtx.clearRect(0, 0, width, height)
        drawRef.current(offCtx, frame)

        ctx.clearRect(0, 0, width, height)
        if (!isRevealing) {
          ctx.drawImage(offscreen, 0, 0)
        } else {
          // Live pixel-by-pixel sketch reveal in crisp 4x4 pixel tiles
          const tile = 4
          const cols = Math.ceil(width / tile)
          const rows = Math.ceil(height / tile)
          const totalTiles = cols * rows
          const revealedCount = Math.floor(progress * totalTiles)

          // Fill subtle paper backing for undrawn area
          ctx.fillStyle = '#f6f4ee'
          ctx.fillRect(0, 0, width, height)

          // Draw completed rows quickly
          const fullRows = Math.floor(revealedCount / cols)
          if (fullRows > 0) {
            ctx.drawImage(offscreen, 0, 0, width, fullRows * tile, 0, 0, width, fullRows * tile)
          }

          // Draw active frontier row tiles
          const remCols = revealedCount % cols
          if (remCols > 0 && fullRows < rows) {
            const rw = Math.min(width, remCols * tile)
            const ry = fullRows * tile
            const rh = Math.min(tile, height - ry)
            ctx.drawImage(offscreen, 0, ry, rw, rh, 0, ry, rw, rh)
          }

          // Draw live sketching brush / pen cursor at the frontier
          if (fullRows < rows) {
            const cx = Math.min(width - tile, remCols * tile)
            const cy = fullRows * tile
            ctx.fillStyle = '#b65c4e'
            ctx.fillRect(cx, cy, tile, tile)
            ctx.fillStyle = '#fffefa'
            ctx.fillRect(cx + 1, cy + 1, 2, 2)
          }
        }
      }

      if (!reducedMotion || isRevealing) {
        rafId = requestAnimationFrame(render)
      }
    }

    rafId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(rafId)
  }, [width, height, fps, liveReveal])

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`pixel-canvas ${className}`.trim()}
      role="img"
      aria-label={ariaLabel}
    />
  )
}
