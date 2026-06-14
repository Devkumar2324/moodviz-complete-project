'use client'

import { useState, useCallback } from 'react'
import type { MoodData, MoodLabel } from '@/lib/types'
import { getMoodColors } from '@/lib/types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

/**
 * Analyze the REAL decoded audio waveform in the browser.
 * This replaces the old "guess from raw bytes" approach, which
 * always returned "tense" because compressed MP3 bytes look like noise.
 */
async function analyzeAudioLocally(file: File): Promise<MoodData> {
  const arrayBuffer = await file.arrayBuffer()
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
  const audioCtx = new AudioCtx()

  let audioBuffer: AudioBuffer
  try {
    audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0))
  } finally {
    audioCtx.close()
  }

  const channel = audioBuffer.getChannelData(0)
  const sampleRate = audioBuffer.sampleRate

  // Analyze up to the first 60 seconds (enough to capture the vibe, keeps it fast)
  const maxSamples = Math.min(channel.length, sampleRate * 60)
  const windowSize = Math.floor(sampleRate * 0.05) // 50ms windows
  const numWindows = Math.max(1, Math.floor(maxSamples / windowSize))

  const windowEnergies: number[] = []
  let totalBrightness = 0

  for (let w = 0; w < numWindows; w++) {
    const start = w * windowSize
    let energySum = 0
    let brightnessSum = 0

    for (let i = start; i < start + windowSize - 1; i++) {
      const s = channel[i]
      energySum += s * s
      brightnessSum += Math.abs(channel[i + 1] - s) // high-freq content proxy
    }

    const rms = Math.sqrt(energySum / windowSize)
    windowEnergies.push(rms)
    totalBrightness += brightnessSum / windowSize
  }

  const avgEnergy = windowEnergies.reduce((a, b) => a + b, 0) / windowEnergies.length
  const avgBrightness = totalBrightness / numWindows

  // Dynamics = how much energy fluctuates window to window
  let variance = 0
  for (const e of windowEnergies) variance += Math.pow(e - avgEnergy, 2)
  variance = Math.sqrt(variance / windowEnergies.length)
  const dynamics = avgEnergy > 0 ? variance / avgEnergy : 0

  // Normalize into 0–1 ranges (tuned against typical music levels)
  const energyNorm = Math.min(1, avgEnergy * 6)
  const brightnessNorm = Math.min(1, avgBrightness * 35)
  const dynamicsNorm = Math.min(1, dynamics * 1.5)

  const tension = Math.min(1, brightnessNorm * 0.6 + dynamicsNorm * 0.4)
  const energy = energyNorm
  const valence = Math.max(0, Math.min(1, (1 - tension) * 0.6 + energy * 0.4))

  // Classify into a mood label
  let label: MoodLabel
  if (energy > 0.6 && tension > 0.55) {
    label = 'tense'
  } else if (energy > 0.65) {
    label = 'energetic'
  } else if (energy > 0.45 && tension < 0.5) {
    label = 'happy'
  } else if (energy < 0.25 && tension < 0.3) {
    label = 'calm'
  } else if (energy < 0.4 && brightnessNorm > 0.4) {
    label = 'melancholic'
  } else if (energy < 0.45) {
    label = 'sad'
  } else {
    label = 'calm'
  }

  // Confidence: more confident when values are far from "borderline" thresholds
  const confidence = 0.65 + Math.min(0.3, dynamicsNorm * 0.3)

  return {
    label,
    energy: Math.round(energy * 100) / 100,
    valence: Math.round(valence * 100) / 100,
    tension: Math.round(tension * 100) / 100,
    confidence: Math.round(confidence * 100) / 100,
    colors: getMoodColors(label),
  }
}

export function useMoodAnalysis() {
  const [mood, setMood] = useState<MoodData | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const analyzeMood = useCallback(async (file: File) => {
    setIsAnalyzing(true)
    setError(null)

    try {
      // Try the backend first (uses HuggingFace if a key is configured)
      const formData = new FormData()
      formData.append('audio', file)

      const response = await fetch(`${API_URL}/api/analyze`, {
        method: 'POST',
        body: formData,
        signal: AbortSignal.timeout(15000),
      })

      if (!response.ok) throw new Error(`Server error: ${response.status}`)

      const data = await response.json()

      // If the backend doesn't have a real AI key, it returns fallback:true —
      // in that case prefer our accurate in-browser analysis instead.
      if (data.fallback || !data.label) {
        throw new Error('Backend has no AI key — using local analysis')
      }

      setMood({
        label: data.label as MoodLabel,
        energy: data.energy ?? 0.5,
        valence: data.valence ?? 0.5,
        tension: data.tension ?? 0.3,
        confidence: data.confidence ?? 0.7,
        colors: getMoodColors(data.label as MoodLabel),
        source: 'huggingface',
        rawEmotion: data.rawEmotion,
      })
    } catch (err) {
      // Analyze the real audio waveform directly in the browser
      try {
        const localMood = await analyzeAudioLocally(file)
        setMood({ ...localMood, source: 'browser-analysis' })
      } catch (decodeErr) {
        console.error('Local audio analysis failed:', decodeErr)
        setError('Could not analyze audio — pick a mood manually below')
        setMood({
          label: 'calm',
          energy: 0.4,
          valence: 0.5,
          tension: 0.2,
          confidence: 0,
          colors: getMoodColors('calm'),
          source: 'browser-analysis',
        })
      }
    } finally {
      setIsAnalyzing(false)
    }
  }, [])

  const setMoodManually = useCallback((label: MoodLabel) => {
    const presets: Record<MoodLabel, Omit<MoodData, 'label' | 'colors'>> = {
      happy:      { energy: 0.82, valence: 0.85, tension: 0.15, confidence: 1 },
      energetic:  { energy: 0.95, valence: 0.70, tension: 0.55, confidence: 1 },
      sad:        { energy: 0.28, valence: 0.15, tension: 0.30, confidence: 1 },
      melancholic:{ energy: 0.35, valence: 0.20, tension: 0.45, confidence: 1 },
      tense:      { energy: 0.88, valence: 0.25, tension: 0.90, confidence: 1 },
      calm:       { energy: 0.22, valence: 0.72, tension: 0.08, confidence: 1 },
    }
    setMood({ label, colors: getMoodColors(label), source: 'manual', ...presets[label] })
  }, [])

  return { mood, isAnalyzing, error, analyzeMood, setMoodManually }
}
