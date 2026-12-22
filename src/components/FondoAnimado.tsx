'use client'

import { useEffect, useRef } from 'react'

/**
 * Fondo de la página: una constelación artificial de orbes de IA.
 * - Los orbes flotan despacio y se enlazan con los que tienen cerca, como una red neuronal.
 * - Por los enlaces viajan señales luminosas (sinapsis) que encienden el orbe al que llegan.
 * - Los orbes mayores llevan un anillo abierto que gira.
 * - Detrás hay una nebulosa de luces (CSS) y una rejilla muy tenue.
 * Todo se dibuja en un canvas 2D, sin librerías. Con "reducir movimiento" queda una imagen fija.
 */

type Orb = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  major: boolean
  glow: number
  phase: number
  spin: number
}

type Pulse = { a: number; b: number; t: number; speed: number }

/** Bioluminiscencia y oro antiguo de la paleta YGGRA. */
const TEAL = [167, 216, 199]
const VIOLET = [185, 154, 96]

const mix = (k: number) => {
  const c = Math.min(1, Math.max(0, k))
  return [
    Math.round(TEAL[0] + (VIOLET[0] - TEAL[0]) * c),
    Math.round(TEAL[1] + (VIOLET[1] - TEAL[1]) * c),
    Math.round(TEAL[2] + (VIOLET[2] - TEAL[2]) * c),
  ]
}

export default function FondoAnimado() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const finePointer = window.matchMedia('(pointer: fine)').matches

    let w = 0
    let h = 0
    let dpr = 1
    let linkDist = 150
    let orbs: Orb[] = []
    let pulses: Pulse[] = []
    let raf = 0
    let last = 0
    let sincePulse = 0
    const pointer = { x: -9999, y: -9999, on: false }

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const small = w < 640
      const count = Math.max(22, Math.min(small ? 34 : 64, Math.round((w * h) / (small ? 20000 : 26000))))
      linkDist = small ? 120 : Math.min(180, Math.max(120, w / 9))

      orbs = Array.from({ length: count }, (_, i) => {
        const major = i % 7 === 0
        const speed = (major ? 6 : 10) + Math.random() * 10
        const ang = Math.random() * Math.PI * 2
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          r: major ? 4.5 + Math.random() * 2.5 : 1.3 + Math.random() * 1.8,
          major,
          glow: 0,
          phase: Math.random() * Math.PI * 2,
          spin: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.35),
        }
      })
      pulses = []
    }

    const step = (dt: number) => {
      for (const o of orbs) {
        o.x += o.vx * dt
        o.y += o.vy * dt
        if (o.x < -20) o.x = w + 20
        else if (o.x > w + 20) o.x = -20
        if (o.y < -20) o.y = h + 20
        else if (o.y > h + 20) o.y = -20
        o.glow = Math.max(0, o.glow - dt * 1.4)
        o.phase += dt * 0.8
      }

      sincePulse += dt
      if (sincePulse > 0.35 && pulses.length < 9) {
        sincePulse = 0
        const a = Math.floor(Math.random() * orbs.length)
        const near: number[] = []
        for (let j = 0; j < orbs.length; j++) {
          if (j === a) continue
          const d = Math.hypot(orbs[j].x - orbs[a].x, orbs[j].y - orbs[a].y)
          if (d < linkDist) near.push(j)
        }
        if (near.length) {
          pulses.push({ a, b: near[Math.floor(Math.random() * near.length)], t: 0, speed: 0.5 + Math.random() * 0.5 })
          orbs[a].glow = Math.max(orbs[a].glow, 0.6)
        }
      }

      for (const p of pulses) p.t += dt * p.speed
      pulses = pulses.filter((p) => {
        const A = orbs[p.a]
        const B = orbs[p.b]
        const stretched = Math.hypot(B.x - A.x, B.y - A.y) > linkDist * 1.2
        if (p.t >= 1) {
          B.glow = 1
          return false
        }
        return !stretched
      })
    }

    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h)

      // Enlaces entre orbes cercanos.
      ctx.lineWidth = 1
      for (let i = 0; i < orbs.length; i++) {
        const A = orbs[i]
        for (let j = i + 1; j < orbs.length; j++) {
          const B = orbs[j]
          const d = Math.hypot(B.x - A.x, B.y - A.y)
          if (d >= linkDist) continue
          const [r, g, b] = mix(((A.x + B.x) / 2) / w)
          const alpha = (1 - d / linkDist) * 0.3
          ctx.strokeStyle = `rgba(${r},${g},${b},${alpha})`
          ctx.beginPath()
          ctx.moveTo(A.x, A.y)
          ctx.lineTo(B.x, B.y)
          ctx.stroke()
        }
      }

      // Enlaces con el puntero.
      if (pointer.on) {
        for (const o of orbs) {
          const d = Math.hypot(o.x - pointer.x, o.y - pointer.y)
          if (d >= linkDist * 1.4) continue
          const [r, g, b] = mix(o.x / w)
          ctx.strokeStyle = `rgba(${r},${g},${b},${(1 - d / (linkDist * 1.4)) * 0.5})`
          ctx.beginPath()
          ctx.moveTo(o.x, o.y)
          ctx.lineTo(pointer.x, pointer.y)
          ctx.stroke()
          o.glow = Math.max(o.glow, 0.35 * (1 - d / (linkDist * 1.4)))
        }
      }

      // Señales (sinapsis) que viajan por los enlaces.
      for (const p of pulses) {
        const A = orbs[p.a]
        const B = orbs[p.b]
        const x = A.x + (B.x - A.x) * p.t
        const y = A.y + (B.y - A.y) * p.t
        const t0 = Math.max(0, p.t - 0.22)
        const x0 = A.x + (B.x - A.x) * t0
        const y0 = A.y + (B.y - A.y) * t0
        const [r, g, b] = mix(x / w)
        const grad = ctx.createLinearGradient(x0, y0, x, y)
        grad.addColorStop(0, `rgba(${r},${g},${b},0)`)
        grad.addColorStop(1, `rgba(${r},${g},${b},0.9)`)
        ctx.strokeStyle = grad
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x, y)
        ctx.stroke()
        const halo = ctx.createRadialGradient(x, y, 0, x, y, 9)
        halo.addColorStop(0, `rgba(${r},${g},${b},0.85)`)
        halo.addColorStop(1, `rgba(${r},${g},${b},0)`)
        ctx.fillStyle = halo
        ctx.beginPath()
        ctx.arc(x, y, 9, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.lineWidth = 1

      // Orbes.
      for (const o of orbs) {
        const [r, g, b] = mix(o.x / w)
        const breathe = 0.75 + 0.25 * Math.sin(o.phase)
        const haloR = o.r * (o.major ? 9 : 6) * (1 + o.glow * 0.8)
        const halo = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, haloR)
        halo.addColorStop(0, `rgba(${r},${g},${b},${(o.major ? 0.38 : 0.26) * breathe + o.glow * 0.45})`)
        halo.addColorStop(1, `rgba(${r},${g},${b},0)`)
        ctx.fillStyle = halo
        ctx.beginPath()
        ctx.arc(o.x, o.y, haloR, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = `rgba(${Math.min(255, r + 60)},${Math.min(255, g + 40)},${Math.min(255, b + 40)},${0.75 + o.glow * 0.25})`
        ctx.beginPath()
        ctx.arc(o.x, o.y, o.r * (1 + o.glow * 0.35), 0, Math.PI * 2)
        ctx.fill()

        if (o.major) {
          const start = time * 0.0006 * o.spin
          ctx.strokeStyle = `rgba(${r},${g},${b},${0.45 + o.glow * 0.4})`
          ctx.lineWidth = 1.4
          ctx.beginPath()
          ctx.arc(o.x, o.y, o.r * 2.6, start, start + Math.PI * 1.55)
          ctx.stroke()
          ctx.lineWidth = 1
        }
      }
    }

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      step(dt)
      draw(now)
      raf = requestAnimationFrame(frame)
    }

    const start = () => {
      build()
      if (reduce) {
        draw(0)
        return
      }
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }

    let resizeTimer = 0
    const onResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        cancelAnimationFrame(raf)
        start()
      }, 200)
    }
    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX
      pointer.y = e.clientY
      pointer.on = true
    }
    const onLeave = () => {
      pointer.on = false
    }

    start()
    window.addEventListener('resize', onResize)
    if (finePointer) {
      window.addEventListener('pointermove', onMove, { passive: true })
      document.addEventListener('pointerleave', onLeave)
    }

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <div className="fondo-animado" aria-hidden="true">
      <span className="fondo-luz fondo-luz-1" />
      <span className="fondo-luz fondo-luz-2" />
      <span className="fondo-luz fondo-luz-3" />
      <span className="fondo-rejilla" />
      <canvas ref={ref} className="fondo-red" />
    </div>
  )
}
