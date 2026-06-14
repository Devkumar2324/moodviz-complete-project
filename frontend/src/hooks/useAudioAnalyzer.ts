'use client'

import { useState, useCallback, useRef } from 'react'
import type { FrequencyBand } from '@/lib/types'

export function useAudioAnalyzer() {
  const [beatIntensity, setBeatIntensity] = useState(0)
  const [frequencyData, setFrequencyData] = useState<FrequencyBand>({ bass: 0, mid: 0, high: 0 })

  const contextRef = useRef<AudioContext | null>(null)
  const analyzerRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null)
  const frameRef = useRef<number>()
  const dataArrayRef = useRef<Uint8Array>()

  // Beat detection state
  const energyHistoryRef = useRef<number[]>([])
  const lastBeatRef = useRef(0)

  const startAnalysis = useCallback((audioElement: HTMLAudioElement) => {
    // Create or resume AudioContext
    if (!contextRef.current) {
      contextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
    }
    const ctx = contextRef.current

    if (ctx.state === 'suspended') ctx.resume()

    // Create analyser
    if (!analyzerRef.current) {
      analyzerRef.current = ctx.createAnalyser()
      analyzerRef.current.fftSize = 2048
      analyzerRef.current.smoothingTimeConstant = 0.8
    }

    // Connect audio element to analyser
    if (!sourceRef.current) {
      sourceRef.current = ctx.createMediaElementSource(audioElement)
      sourceRef.current.connect(analyzerRef.current)
      analyzerRef.current.connect(ctx.destination)
    }

    const bufferLength = analyzerRef.current.frequencyBinCount
    dataArrayRef.current = new Uint8Array(bufferLength) as Uint8Array<ArrayBuffer>

    const analyze = () => {
      if (!analyzerRef.current || !dataArrayRef.current) return

      analyzerRef.current.getByteFrequencyData(dataArrayRef.current as Uint8Array<ArrayBuffer>)

      const data = dataArrayRef.current
      const nyquist = ctx.sampleRate / 2
      const binHz = nyquist / data.length

      // Frequency bands
      const bassEnd = Math.floor(250 / binHz)
      const midEnd = Math.floor(4000 / binHz)

      let bassSum = 0, midSum = 0, highSum = 0

      for (let i = 0; i < data.length; i++) {
        const v = data[i] / 255
        if (i < bassEnd) bassSum += v
        else if (i < midEnd) midSum += v
        else highSum += v
      }

      const bass = Math.min(1, bassSum / bassEnd)
      const mid = Math.min(1, midSum / (midEnd - bassEnd))
      const high = Math.min(1, highSum / (data.length - midEnd))

      setFrequencyData({ bass, mid, high })

      // Beat detection using energy threshold
      const currentEnergy = bass * 0.6 + mid * 0.3 + high * 0.1
      energyHistoryRef.current.push(currentEnergy)
      if (energyHistoryRef.current.length > 43) {
        energyHistoryRef.current.shift()
      }

      const avgEnergy = energyHistoryRef.current.reduce((a, b) => a + b, 0) / energyHistoryRef.current.length
      const variance = energyHistoryRef.current.reduce((a, b) => a + Math.pow(b - avgEnergy, 2), 0) / energyHistoryRef.current.length

      const threshold = (-0.0025714 * variance) + 1.5142857
      const isBeat = currentEnergy > threshold * avgEnergy && Date.now() - lastBeatRef.current > 200

      if (isBeat) {
        lastBeatRef.current = Date.now()
        setBeatIntensity(Math.min(1, currentEnergy * 1.5))
        setTimeout(() => setBeatIntensity(prev => prev * 0.3), 100)
      } else {
        setBeatIntensity(prev => prev * 0.92)
      }

      frameRef.current = requestAnimationFrame(analyze)
    }

    analyze()
  }, [])

  const stopAnalysis = useCallback(() => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current)
    }
    setBeatIntensity(0)
    setFrequencyData({ bass: 0, mid: 0, high: 0 })
  }, [])

  return { beatIntensity, frequencyData, startAnalysis, stopAnalysis }
}
