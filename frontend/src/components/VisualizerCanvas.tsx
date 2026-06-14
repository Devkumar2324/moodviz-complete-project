'use client'

import { useEffect, useRef, useCallback } from 'react'
import type { MoodData, FrequencyBand } from '@/lib/types'
import { getMoodColors } from '@/lib/types'

interface Props {
  mood: MoodData
  isPlaying: boolean
  beatIntensity: number
  frequencyData: FrequencyBand
  beatData: any
}

interface Particle {
  x: number; y: number
  vx: number; vy: number
  r: number; alpha: number
  color: string; life: number; maxLife: number
}

export default function VisualizerCanvas({ mood, isPlaying, beatIntensity, frequencyData }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<number>()
  const timeRef = useRef(0)
  const particlesRef = useRef<Particle[]>([])
  const prevMoodRef = useRef(mood.label)

  const spawnParticles = useCallback((W: number, H: number, colors: ReturnType<typeof getMoodColors>, count: number) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = Math.random() * 3 + 1
      particlesRef.current.push({
        x: W / 2 + (Math.random() - 0.5) * W * 0.4,
        y: H / 2 + (Math.random() - 0.5) * H * 0.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: Math.random() * 4 + 1,
        alpha: Math.random() * 0.6 + 0.2,
        color: Math.random() > 0.5 ? colors.primary : colors.secondary,
        life: 0,
        maxLife: Math.random() * 120 + 60,
      })
    }
    // Cap particles
    if (particlesRef.current.length > 200) {
      particlesRef.current = particlesRef.current.slice(-200)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!

    const resize = () => {
      canvas.width = canvas.offsetWidth * devicePixelRatio
      canvas.height = canvas.offsetHeight * devicePixelRatio
      ctx.scale(devicePixelRatio, devicePixelRatio)
    }
    resize()
    window.addEventListener('resize', resize)

    const draw = () => {
      const W = canvas.offsetWidth
      const H = canvas.offsetHeight
      const t = timeRef.current++
      const colors = getMoodColors(mood.label)
      const beat = beatIntensity
      const bass = frequencyData.bass
      const mid = frequencyData.mid
      const high = frequencyData.high

      // Mood-specific parameters
      const energy = isPlaying ? (bass * 0.6 + mood.energy * 0.4) : mood.energy * 0.4
      const tension = mood.tension
      const valence = mood.valence

      // Trail fade — tension = sharper, calm = softer
      const fadeAlpha = tension > 0.6 ? 0.25 : valence > 0.6 ? 0.08 : 0.12
      ctx.fillStyle = colors.bg + Math.round(fadeAlpha * 255).toString(16).padStart(2, '0')
      ctx.fillRect(0, 0, W, H)

      ctx.save()

      // ── 1. Background rings ──
      const ringCount = mood.label === 'calm' ? 5 : mood.label === 'tense' ? 8 : 6
      for (let r = 1; r <= ringCount; r++) {
        const baseR = (W * 0.08 * r) + energy * 40 + beat * 30
        ctx.beginPath()
        ctx.arc(W / 2, H / 2, baseR, 0, Math.PI * 2)
        ctx.strokeStyle = r % 2 ? colors.primary : colors.secondary
        ctx.lineWidth = mood.label === 'tense' ? 1.5 : 0.8
        ctx.globalAlpha = 0.15 + energy * 0.25 + beat * 0.3
        ctx.stroke()
      }

      // ── 2. Mood-specific main visual ──
      ctx.globalAlpha = 1

      if (mood.label === 'happy' || mood.label === 'energetic') {
        // Starburst / radial lines
        const spokes = mood.label === 'energetic' ? 24 : 16
        for (let i = 0; i < spokes; i++) {
          const angle = (i / spokes) * Math.PI * 2 + t * 0.01
          const len = (W * 0.12) + energy * W * 0.18 + beat * W * 0.08
            + Math.sin(t * 0.05 + i) * W * 0.04
          const x2 = W / 2 + Math.cos(angle) * len
          const y2 = H / 2 + Math.sin(angle) * len
          const grad = ctx.createLinearGradient(W / 2, H / 2, x2, y2)
          grad.addColorStop(0, colors.primary + 'cc')
          grad.addColorStop(1, colors.accent + '00')
          ctx.beginPath()
          ctx.moveTo(W / 2, H / 2)
          ctx.lineTo(x2, y2)
          ctx.strokeStyle = grad
          ctx.lineWidth = 1.5 + beat * 3
          ctx.globalAlpha = 0.6 + energy * 0.3
          ctx.stroke()
        }
      }

      if (mood.label === 'sad' || mood.label === 'melancholic') {
        // Slow dripping waves
        for (let wave = 0; wave < 3; wave++) {
          ctx.beginPath()
          const offset = wave * (H / 4) + H / 6
          ctx.moveTo(0, offset)
          for (let x = 0; x <= W; x += 4) {
            const speed = 0.015 + wave * 0.005
            const amp = (40 + energy * 80 + beat * 30) * (1 - wave * 0.2)
            const y = offset + Math.sin(x * 0.008 + t * speed) * amp
                              + Math.sin(x * 0.02 + t * speed * 0.7) * amp * 0.3
            ctx.lineTo(x, y)
          }
          const grad = ctx.createLinearGradient(0, 0, W, 0)
          grad.addColorStop(0, colors.primary + '00')
          grad.addColorStop(0.5, colors.primary + 'aa')
          grad.addColorStop(1, colors.primary + '00')
          ctx.strokeStyle = grad
          ctx.lineWidth = 1.5 - wave * 0.3
          ctx.globalAlpha = 0.5 - wave * 0.1
          ctx.stroke()
        }
      }

      if (mood.label === 'tense') {
        // Erratic frequency bars + lightning
        const bars = 64
        for (let i = 0; i < bars; i++) {
          const x = (i / bars) * W
          const barW = (W / bars) - 1
          const noise = Math.sin(i * 0.8 + t * 0.2) * 0.5 + 0.5
          const barH = noise * energy * H * 0.7 + beat * H * 0.2
          const hue = i % 2 ? colors.primary : colors.secondary
          ctx.fillStyle = hue
          ctx.globalAlpha = 0.7 + energy * 0.3
          ctx.fillRect(x, H / 2 - barH / 2, barW, barH)
        }
        // Random lightning bolt on beat
        if (beat > 0.5 && Math.random() > 0.7) {
          ctx.beginPath()
          let lx = Math.random() * W
          let ly = 0
          ctx.moveTo(lx, ly)
          while (ly < H) {
            lx += (Math.random() - 0.5) * 80
            ly += Math.random() * 60 + 20
            ctx.lineTo(lx, ly)
          }
          ctx.strokeStyle = colors.accent
          ctx.lineWidth = 1.5
          ctx.globalAlpha = beat * 0.9
          ctx.stroke()
        }
      }

      if (mood.label === 'calm') {
        // Smooth Lissajous / breathing circle
        ctx.beginPath()
        const segments = 200
        for (let i = 0; i <= segments; i++) {
          const theta = (i / segments) * Math.PI * 2
          const r = (W * 0.2) + energy * W * 0.08 + Math.sin(t * 0.02 + theta * 3) * W * 0.04
          const x = W / 2 + Math.cos(theta) * r
          const y = H / 2 + Math.sin(theta + t * 0.008) * r * 0.7
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
        }
        ctx.closePath()
        const grad2 = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, W*0.3)
        grad2.addColorStop(0, colors.primary + '44')
        grad2.addColorStop(1, colors.secondary + '11')
        ctx.fillStyle = grad2
        ctx.fill()
        ctx.strokeStyle = colors.primary
        ctx.lineWidth = 1.5
        ctx.globalAlpha = 0.5 + energy * 0.3
        ctx.stroke()
      }

      // ── 3. Frequency spectrum at bottom ──
      if (isPlaying) {
        const specBars = 80
        for (let i = 0; i < specBars; i++) {
          const frac = i / specBars
          let fVal: number
          if (frac < 0.3) fVal = bass
          else if (frac < 0.75) fVal = mid
          else fVal = high
          // Add per-bar noise
          fVal = fVal * (0.5 + Math.sin(i * 1.3 + t * 0.1) * 0.5)
          const barH = fVal * 60 + beat * 20
          const x = (i / specBars) * W
          ctx.fillStyle = colors.primary
          ctx.globalAlpha = 0.4
          ctx.fillRect(x, H - barH, W / specBars - 1, barH)
        }
      }

      // ── 4. Particles ──
      ctx.globalAlpha = 1
      // Spawn on beat
      if (beat > 0.4 && isPlaying) {
        spawnParticles(W, H, colors, Math.floor(beat * 8))
      }

      particlesRef.current = particlesRef.current.filter(p => p.life < p.maxLife)
      particlesRef.current.forEach(p => {
        p.x += p.vx * (1 + beat * 2)
        p.y += p.vy * (1 + beat * 2)
        p.life++
        p.vx *= 0.98
        p.vy *= 0.98
        const lifeFrac = p.life / p.maxLife
        const alpha = p.alpha * (1 - lifeFrac)
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r * (1 + beat), 0, Math.PI * 2)
        ctx.fillStyle = p.color
        ctx.globalAlpha = alpha
        ctx.fill()
      })

      // ── 5. Center orb ──
      const orbR = 30 + energy * 20 + beat * 25
      const orbGrad = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, orbR)
      orbGrad.addColorStop(0, colors.primary + 'ff')
      orbGrad.addColorStop(0.4, colors.secondary + '88')
      orbGrad.addColorStop(1, colors.primary + '00')
      ctx.beginPath()
      ctx.arc(W/2, H/2, orbR, 0, Math.PI * 2)
      ctx.fillStyle = orbGrad
      ctx.globalAlpha = 0.6 + beat * 0.4
      ctx.fill()

      ctx.restore()
      frameRef.current = requestAnimationFrame(draw)
    }

    frameRef.current = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frameRef.current!)
      window.removeEventListener('resize', resize)
    }
  }, [mood, isPlaying, beatIntensity, frequencyData, spawnParticles])

  // Re-spawn particles on mood change
  useEffect(() => {
    if (mood.label !== prevMoodRef.current) {
      particlesRef.current = []
      prevMoodRef.current = mood.label
    }
  }, [mood.label])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ display: 'block' }}
    />
  )
}
