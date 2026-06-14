'use client'

import { useRef, useEffect, useCallback, useState } from 'react'
import type { MoodData, DrawingShape } from '@/lib/types'
import { getMoodColors } from '@/lib/types'

interface Props {
  mood: MoodData
  isPlaying: boolean
  beatIntensity: number
  shapes: DrawingShape[]
  onAddShape: (shape: DrawingShape) => void
}

export default function DrawingCanvas({ mood, isPlaying, beatIntensity, shapes, onAddShape }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<number>()
  const isDrawingRef = useRef(false)
  const currentPathRef = useRef<{ x: number; y: number }[]>([])
  const timeRef = useRef(0)
  const [brushColor, setBrushColor] = useState<string>('')

  useEffect(() => {
    const colors = getMoodColors(mood.label)
    setBrushColor(colors.primary)
  }, [mood.label])

  const getPos = (e: MouseEvent | TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect()
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    return {
      x: (clientX - rect.left) / rect.width * canvas.offsetWidth,
      y: (clientY - rect.top) / rect.height * canvas.offsetHeight,
    }
  }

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

    // Animation loop — animate the drawn shapes to the beat
    const animate = () => {
      const W = canvas.offsetWidth
      const H = canvas.offsetHeight
      const t = timeRef.current++
      const beat = beatIntensity

      ctx.clearRect(0, 0, W, H)

      const colors = getMoodColors(mood.label)

      // Draw each saved shape with beat animation
      shapes.forEach((shape, si) => {
        if (shape.points.length < 2) return
        ctx.save()

        // Beat pulse: scale from center of shape
        const cx = shape.points.reduce((a, p) => a + p.x, 0) / shape.points.length
        const cy = shape.points.reduce((a, p) => a + p.y, 0) / shape.points.length
        const scale = 1 + beat * 0.08 * (Math.sin(t * 0.05 + si) * 0.5 + 0.5)

        ctx.translate(cx, cy)
        ctx.scale(scale, scale)
        ctx.translate(-cx, -cy)

        // Color shift on beat
        const hueShift = Math.sin(t * 0.03 + si * 0.5) * 20
        ctx.beginPath()
        ctx.moveTo(shape.points[0].x, shape.points[0].y)
        shape.points.forEach(p => ctx.lineTo(p.x, p.y))
        ctx.strokeStyle = shape.color
        ctx.lineWidth = shape.lineWidth * (1 + beat * 0.5)
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.globalAlpha = 0.7 + beat * 0.3
        ctx.shadowColor = shape.color
        ctx.shadowBlur = beat * 20
        ctx.stroke()

        ctx.restore()
      })

      // Draw current in-progress stroke
      if (isDrawingRef.current && currentPathRef.current.length > 1) {
        ctx.beginPath()
        ctx.moveTo(currentPathRef.current[0].x, currentPathRef.current[0].y)
        currentPathRef.current.forEach(p => ctx.lineTo(p.x, p.y))
        ctx.strokeStyle = brushColor || colors.primary
        ctx.lineWidth = 3
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.globalAlpha = 0.9
        ctx.stroke()
      }

      frameRef.current = requestAnimationFrame(animate)
    }
    frameRef.current = requestAnimationFrame(animate)

    // Mouse events
    const onDown = (e: MouseEvent) => {
      isDrawingRef.current = true
      const pos = getPos(e, canvas)
      currentPathRef.current = [pos]
    }
    const onMove = (e: MouseEvent) => {
      if (!isDrawingRef.current) return
      currentPathRef.current.push(getPos(e, canvas))
    }
    const onUp = () => {
      if (!isDrawingRef.current) return
      isDrawingRef.current = false
      if (currentPathRef.current.length > 2) {
        const colors = getMoodColors(mood.label)
        onAddShape({
          id: Date.now().toString(),
          points: [...currentPathRef.current],
          color: brushColor || colors.primary,
          lineWidth: 3,
          createdAt: Date.now(),
        })
      }
      currentPathRef.current = []
    }

    // Touch events
    const onTouchStart = (e: TouchEvent) => { e.preventDefault(); onDown(e as any) }
    const onTouchMove = (e: TouchEvent) => { e.preventDefault(); onMove(e as any) }
    const onTouchEnd = () => onUp()

    canvas.addEventListener('mousedown', onDown)
    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('mouseup', onUp)
    canvas.addEventListener('mouseleave', onUp)
    canvas.addEventListener('touchstart', onTouchStart, { passive: false })
    canvas.addEventListener('touchmove', onTouchMove, { passive: false })
    canvas.addEventListener('touchend', onTouchEnd)

    return () => {
      cancelAnimationFrame(frameRef.current!)
      canvas.removeEventListener('mousedown', onDown)
      canvas.removeEventListener('mousemove', onMove)
      canvas.removeEventListener('mouseup', onUp)
      canvas.removeEventListener('mouseleave', onUp)
      canvas.removeEventListener('touchstart', onTouchStart)
      canvas.removeEventListener('touchmove', onTouchMove)
      canvas.removeEventListener('touchend', onTouchEnd)
    }
  }, [mood, beatIntensity, shapes, onAddShape, brushColor])

  const colorOptions = (() => {
    const c = getMoodColors(mood.label)
    return [c.primary, c.secondary, c.accent, '#ffffff', '#ff00ff', '#00ffff']
  })()

  return (
    <>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full drawing-canvas z-10"
        style={{ touchAction: 'none' }}
      />
      {/* Color picker overlay */}
      <div className="absolute bottom-20 left-4 z-20 flex flex-col gap-2 items-center">
        <span className="text-xs text-white/40 mb-1">Brush</span>
        {colorOptions.map(color => (
          <button
            key={color}
            onClick={() => setBrushColor(color)}
            className="w-7 h-7 rounded-full transition-transform hover:scale-110"
            style={{
              background: color,
              border: brushColor === color ? '2px solid white' : '2px solid transparent',
              boxShadow: brushColor === color ? `0 0 8px ${color}` : 'none',
            }}
          />
        ))}
      </div>
    </>
  )
}
